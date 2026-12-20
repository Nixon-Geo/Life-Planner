"""Integration regression tests with synthetic calendar data, no Google requests."""
from daily import URL, NOW
import os
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse, parse_qs, unquote
import json

base = URL
day = '2027-01-11'
client_id = '123456789-test-client.apps.googleusercontent.com'
calendar_id = 'test@group.calendar.google.com'
account = ['test-google-sub']
records = {}
changes = []
writes = []
queries = []
faults = []
revision = 0

def save_remote(key, title, *, start='16:00', end='17:00', day=day, all_day=False):
    global revision
    revision += 1
    row = dict(id=key, etag=f'"{revision}"', summary=title, description='', status='confirmed')
    if all_day:
        row.update(start={'date':day}, end={'date':'2027-01-12'})
    else:
        row.update(start={'dateTime':f'{day}T{start}:00+01:00'}, end={'dateTime':f'{day}T{end}:00+01:00'})
    records[key] = row
    changes.append(row.copy())
    return row

def delete_remote(key):
    global revision
    revision += 1
    row = dict(id=key, status='cancelled', etag=f'"{revision}"')
    records[key] = row
    changes.append(row.copy())

save_remote('external-event', 'Wpis z Google')

gis = """window.google = { accounts: { oauth2: {
  initTokenClient: config => ({requestAccessToken: () => setTimeout(() => config.callback({
    access_token: "mock-token", expires_in: 3600, scope: "openid https://www.googleapis.com/auth/calendar.app.created"
  }), 0)}),
  revoke: (token, callback) => callback({successful:true})
}}};"""

def route_api(route):
    parsed = urlparse(route.request.url)
    path = unquote(parsed.path.removeprefix('/calendar/v3/'))
    method = route.request.method
    data = route.request.post_data_json if route.request.post_data else {}
    headers = {'access-control-allow-origin': '*'}
    assert route.request.headers.get('authorization') == 'Bearer mock-token'
    def respond(value, status=200):
        if value is None:
            route.fulfill(status=status, headers=headers)
        else:
            route.fulfill(status=status, headers=headers, json=value)
    if path == 'calendars' and method == 'POST':
        assert data['summary'] == 'LifeOS'
        assert data['timeZone'] == 'Europe/Warsaw'
        writes.append(('create_calendar', calendar_id))
        return respond({'id':calendar_id})
    if path == f'calendars/{calendar_id}':
        return respond({'id':calendar_id})
    if path == f'calendars/{calendar_id}/events':
        if method == 'GET':
            params = parse_qs(parsed.query)
            queries.append(params)
            since = params.get('syncToken', [''])[0]
            if faults and faults[0] == 'invalidate_cursor' and since:
                faults.pop(0)
                return respond({'error': 'bad cursor'}, 410)
            if faults and faults[0] == 'incomplete':
                faults.pop(0)
                return respond({})
            if since:
                recent = {row['id']:row for row in changes[int(since):]}
                return respond(dict(items=list(recent.values()),nextSyncToken=str(len(changes))))
            return respond(dict(items=list(records.values()),nextSyncToken=str(len(changes))))
        assert method == 'POST'
        key = data['id']
        writes.append(('post', key, data['summary']))
        if key in records:
            return respond({'error':'exists'}, 409)
        dates = data['start'], data['end']
        row = save_remote(key, data['summary'], start=dates[0].get('dateTime','')[11:16],
            end=dates[1].get('dateTime','')[11:16], all_day=bool(dates[0].get('date')))
        return respond(row, 200)
    key = path.rsplit('/',1)[1]
    if method == 'GET':
        return respond(records[key]) if key in records else respond({'error':'missing'}, 404)
    if key not in records:
        return respond({'error':'missing'}, 404)
    assert 'if-match' in route.request.headers
    if faults and faults[0] == 'change_on_write':
        faults.pop(0)
        save_remote(key, 'Nowsza edycja w Google', all_day=True)
        return respond({'error':'precondition'}, 412)
    if route.request.headers['if-match'] != records[key]['etag']:
        return respond({'error':'precondition'}, 412)
    if method == 'DELETE':
        writes.append(('delete', key))
        delete_remote(key)
        return respond(None, 204)
    assert method == 'PATCH'
    writes.append(('patch', key, data['summary']))
    dates = data['start'], data['end']
    row = save_remote(key, data['summary'], start=dates[0].get('dateTime','')[11:16] if dates[0].get('dateTime') else '',
        end=dates[1].get('dateTime','')[11:16] if dates[1].get('dateTime') else '',
        all_day=bool(dates[0].get('date')))
    return respond(row)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    ctx = browser.new_context(viewport={'width':390,'height':820}, is_mobile=True,has_touch=True, timezone_id='America/Los_Angeles')
    def intercept_userinfo(route):
        assert route.request.headers.get('authorization') == 'Bearer mock-token'
        route.fulfill(status=200, json={'sub':account[0]},headers={'access-control-allow-origin':'*'})
    ctx.route('https://accounts.google.com/gsi/client', lambda route: route.fulfill(status=200,content_type='application/javascript',body=gis))
    ctx.route('https://openidconnect.googleapis.com/v1/userinfo',intercept_userinfo)
    ctx.route('https://www.googleapis.com/calendar/v3/**',route_api)
    page = ctx.new_page()
    page.clock.install(time=NOW)
    page.set_default_timeout(6500)
    errors=[]
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(base)
    def nav(name):
        page.get_by_role('navigation',name='Nawigacja mobilna').get_by_role('link',name=name,exact=True).click()
    def settings():
        nav('Więcej')
        page.get_by_role('link',name='Ustawienia i integracje').click()
        return page.get_by_role('region',name='Google Calendar')
    def save():
        page.get_by_role('button',name='Zapisz',exact=True).click()
        expect(page.get_by_role('dialog')).to_have_count(0)
    def sync(conflict=False):
        panel = settings()
        panel.get_by_role('button',name='Synchronizuj',exact=True).click()
        expect(panel.get_by_role('status').filter(has_text='Konflikty do rozstrzygnięcia' if conflict else 'zsynchronizowany')).to_be_visible(timeout=9000)
        return panel
    def add_event(title, share):
        page.get_by_role('button',name='Wydarzenie',exact=True).click()
        page.get_by_label('Nazwa',exact=True).fill(title)
        if share:
            page.get_by_label('Synchronizuj z kalendarzem LifeOS w Google').check()
        save()

    nav('Kalendarz')
    add_event('Mój nieudostępniony wpis', False)
    add_event('Mój synchronizowany wpis', True)
    panel = settings()
    panel.get_by_label('Identyfikator klienta OAuth Google').fill(client_id)
    panel.get_by_role('button',name='Przygotuj logowanie Google').click()
    panel.get_by_role('button',name='Połącz i utwórz kalendarz LifeOS').click()
    expect(panel.get_by_role('status').filter(has_text='zsynchronizowany')).to_be_visible(timeout=9000)
    assert [row[2] for row in writes if row[0]=='post'] == ['Mój synchronizowany wpis'], writes
    assert len(queries) == 1
    remote_id = next(row[1] for row in writes if row[0]=='post')
    nav('Kalendarz')
    expect(page.get_by_role('button',name='Edytuj wydarzenie: Wpis z Google')).to_have_count(1)
    expect(page.get_by_role('button',name='Edytuj wydarzenie: Mój nieudostępniony wpis')).to_be_visible()

    page.get_by_role('button',name='Edytuj wydarzenie: Mój synchronizowany wpis').click()
    page.get_by_label('Nazwa',exact=True).fill('Edycja z LifeOS')
    page.get_by_label('Wydarzenie całodniowe').check()
    save()
    sync()
    assert records[remote_id]['summary']=='Edycja z LifeOS'
    assert records[remote_id]['start']=={'date':day}
    assert queries[-1].get('syncToken')
    save_remote(remote_id,'Zmiana z Google',all_day=True)
    sync()
    nav('Kalendarz')
    expect(page.get_by_role('button',name='Edytuj wydarzenie: Zmiana z Google')).to_have_count(1)
    expect(page.get_by_role('button',name='Edytuj wydarzenie: Edycja z LifeOS')).to_have_count(0)

    page.get_by_role('button',name='Edytuj wydarzenie: Zmiana z Google').click()
    page.get_by_label('Nazwa',exact=True).fill('Równoległa zmiana z LifeOS')
    save()
    faults.append('change_on_write')
    panel=sync(True)
    expect(panel.get_by_role('heading',name='Konflikty zmian')).to_be_visible()
    assert records[remote_id]['summary']=='Nowsza edycja w Google'
    panel.get_by_role('button',name='Zachowaj wersję LifeOS').click()
    expect(panel.get_by_role('heading',name='Konflikty zmian')).to_have_count(0)
    expect(panel.get_by_role('status').filter(has_text='zsynchronizowany')).to_be_visible(timeout=9000)
    assert records[remote_id]['summary']=='Równoległa zmiana z LifeOS'
    print('Google mock: OAuth, private scope, one export, import, outgoing and incoming edits, optimistic lock and conflict resolution OK.',flush=True)

    faults.append('invalidate_cursor')
    delete_remote('external-event')
    sync()
    nav('Kalendarz')
    expect(page.get_by_role('button',name='Edytuj wydarzenie: Wpis z Google')).to_have_count(0)
    page.get_by_role('button',name='Edytuj wydarzenie: Równoległa zmiana z LifeOS').click()
    page.get_by_role('button',name='Usuń',exact=True).click()
    page.get_by_role('button',name='Usuń',exact=True).click()
    expect(page.get_by_role('dialog')).to_have_count(0)
    panel=sync()
    assert records[remote_id]['status']=='cancelled'
    panel.get_by_text('Połącz drugie urządzenie').click()
    expect(panel.get_by_text(calendar_id,exact=True)).to_be_visible()
    assert 'mock-token' not in json.dumps(ctx.storage_state(indexed_db=True))
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    panel.get_by_text('Kopiuj konfigurację').click()
    setup = page.evaluate('navigator.clipboard.readText()')
    assert setup == f'LifeOS {client_id} {calendar_id}'
    with page.expect_download() as downloaded:
        page.get_by_text('Pobierz dane JSON').click()
    contents = downloaded.value.path().read_text()
    for forbidden in ('googleBindings', 'googleLinks', 'shareWithGoogle', 'mock-token', client_id, calendar_id, account[0]):
        assert forbidden not in contents

    faults.extend(['invalidate_cursor', 'incomplete'])
    panel.get_by_role('button', name='Synchronizuj', exact=True).click()
    expect(panel.get_by_role('alert')).to_contain_text('niepełną listę')
    nav('Dzisiaj')
    page.get_by_role('button', name='Szybkie dodawanie', exact=True).click()
    page.get_by_label('Wpisz lub podyktuj polecenie').fill('Dzisiaj o 17 trening')
    page.get_by_role('button', name='Rozpoznaj', exact=True).click()
    page.get_by_label('Synchronizuj z kalendarzem LifeOS w Google').check()
    save_remote('school', 'Szkoła', start='08:00', end='16:00')
    save()
    page.clock.fast_forward(1900)
    expect(page.locator('.school-hours')).to_have_text('Szkoła 08:00–16:00')
    panel = settings()
    expect(panel.get_by_role('status').filter(has_text='zsynchronizowany')).to_be_visible()
    assert [w[2] for w in writes if w[0] == 'post'].count('Trening') == 1
    page.clock.fast_forward(3601000)
    expect(panel.get_by_role('alert')).to_contain_text('wygasła')
    page.reload()
    panel=page.get_by_role('region',name='Google Calendar')
    panel.get_by_role('button',name='Przygotuj logowanie Google').click()
    expect(panel.get_by_role('button',name='Połącz konto Google')).to_be_visible()
    account[0]='different-account'
    panel.get_by_role('button',name='Połącz konto Google').click()
    expect(panel.get_by_role('alert')).to_contain_text('innym kontem Google')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert errors == [],errors
    print('Google mock: remote and local deletion, expired cursor recovery, token memory and account isolation OK.',flush=True)
