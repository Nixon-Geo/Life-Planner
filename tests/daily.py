"""Run against a local production build in fresh Chromium contexts."""
import json
import os
from datetime import datetime, timezone
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

URL = os.getenv('LIFE_OS_URL', 'http://localhost:4173/')
if urlparse(URL).hostname not in ('localhost', '127.0.0.1'):
    raise ValueError('Use a local Life OS build')
NOW = datetime(2027, 1, 11, 6, tzinfo=timezone.utc)


def button(page, name):
    return page.get_by_role('button', name=name, exact=True)


def open_page(ctx, route):
    page = ctx.new_page()
    page.clock.install(time=NOW)
    page.set_default_timeout(6000)
    page.goto(URL + '#' + route)
    return page


def save(page):
    button(page, 'Zapisz').click()
    expect(page.get_by_role('dialog')).to_have_count(0)


def daily(browser, width):
    mobile = width < 820
    ctx = browser.new_context(viewport={'width': width, 'height': 780},
                              is_mobile=mobile, has_touch=mobile)
    errors = []
    ctx.on('weberror', lambda err: errors.append(err.error))
    page = open_page(ctx, 'today')
    button(page, 'Dodaj zadanie').click()
    expect(page.locator('[name=due]')).to_have_value('2027-01-11')
    page.locator('[name=title]').fill('Zaległy blok')
    page.locator('[name=due]').fill('')
    page.get_by_label('Zaplanuj w kalendarzu').check()
    page.locator('[name=slotDay]').fill('2027-01-10')
    save(page)
    button(page, 'Zaplanuj zadanie: Zaległy blok').click()
    expect(page.locator('[name=slotDay]')).to_have_value('2027-01-11')
    save(page)
    expect(page.locator('.timeline-row', has_text='Zaległy blok')).to_have_count(1)

    other = open_page(ctx, 'calendar')
    label = 'Edytuj zadanie: Zaległy blok'
    button(page, label).click()
    button(other, label).click()
    other.locator('[name=title]').fill('Nowa wersja')
    save(other)
    button(page, 'Zapisz').click()
    expect(page.get_by_role('alert')).to_contain_text('zmienił się')
    for _ in range(2):
        button(page, 'Usuń').click()
    expect(page.get_by_role('alert')).to_contain_text('zmienił się')
    button(page, 'Zamknij').click()
    expect(button(page, 'Edytuj zadanie: Nowa wersja')).to_be_visible()

    for mode in ('Dzień', 'Tydzień', 'Miesiąc', 'Lista'):
        button(other, mode).click()
        assert other.evaluate('document.documentElement.scrollWidth <= innerWidth'), mode
    other.get_by_label('Przejdź do daty').fill('2027-05-01')
    button(other, 'Wydarzenie').click()
    expect(other.locator('[name=day]')).to_have_value('2027-05-01')
    button(other, 'Zamknij').click()
    other.get_by_role('link', name='Połącz Google Calendar').click()
    panel = other.locator('#google-calendar')
    expect(panel).to_be_in_viewport()
    assert other.evaluate('document.documentElement.scrollWidth <= innerWidth')

    expect(page.locator('.daily-metrics')).to_be_visible()
    page.wait_for_function('navigator.serviceWorker.ready.then(() => true)')
    ctx.set_offline(True)
    with other.expect_download() as downloaded:
        button(other, 'Pobierz dane JSON').click()
    archive = json.loads(downloaded.value.path().read_text())
    assert archive['format'] == 'life-os-archive'
    assert [t['title'] for t in archive['data']['tasks']].count('Nowa wersja') == 1
    assert not errors, errors
    ctx.close()
    print(f'{width}px OK', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        for width in (320, 390, 1440):
            daily(browser, width)
        browser.close()
