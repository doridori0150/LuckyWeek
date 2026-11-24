#!/usr/bin/env python3
"""럭키 위크 — 게임과 흐름 편집기를 같이 띄우는 작은 서버(내 컴퓨터에서만 돈다)

  python3 tools/serve.py            # http://127.0.0.1:8778  게임, /tools/flow/  흐름 · 개방 편집기
  python3 tools/serve.py 9000

편집기는 js/flow.js 한 파일을 읽고 쓴다. 저장할 때마다 앞의 것을 tools/.flow-backup/ 에 남긴다(가장 새것 40개).
게임은 새로고침하면 바뀐 값을 읽는다(이 서버는 브라우저가 옛 파일을 붙들지 않게 no-store로 보낸다).
"""
import json, os, re, sys, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FLOW = os.path.join(ROOT, 'js', 'flow.js')
BACKUP = os.path.join(ROOT, 'tools', '.flow-backup')
KEEP = 40
HEAD = ('// 럭키 위크 — 플레이 흐름 · 개방 표. 편집기(python3 tools/serve.py → /tools/flow/)가 이 파일을 통째로 다시 쓴다.\n'
        '// 손으로 고쳐도 되지만 「const FLOW = { … };」 꼴과 JSON 문법(열쇠에 큰따옴표)을 지킬 것.\n')
FLOW_RE = re.compile(r'^const FLOW = (\{.*\});\s*\Z', re.S | re.M)   # 줄 머리의 것만(머리말 주석 속 글에 걸리지 않게)
ORDER = ['finalWeek', 'chapters', 'kTable', 'targets', 'kGrow', 'tRate', 'tRateGrow', 'bossMult', 'chapMult', 'winCap', 'boardSpan', 'boardSpanLate', 'startMoney', 'introWin', 'relicPrice', 'ticketNeed', 'unlock', 'memo']


def read_flow():
    with open(FLOW, encoding='utf-8') as f:
        s = f.read()
    m = FLOW_RE.search(s)
    if not m:
        raise ValueError('js/flow.js에서 「const FLOW = { … };」를 찾지 못했다')
    return json.loads(m.group(1))


def check(d, old):
    """꼴이 맞는지 본다. 틀리면 이유를 글로 돌려준다(맞으면 '')."""
    num = lambda v, lo, hi: isinstance(v, (int, float)) and not isinstance(v, bool) and lo <= v <= hi
    if not isinstance(d, dict):
        return '표가 아니다'
    if set(d) != set(old):
        return '칸이 다르다: ' + ', '.join(sorted(set(d) ^ set(old)))
    if not (isinstance(d['finalWeek'], int) and 5 <= d['finalWeek'] <= 104):
        return '마지막 주는 5~104'
    n = len(d['kTable']) if isinstance(d['kTable'], list) else 0
    for k, lo, hi in (('kTable', 0.1, 1000), ('targets', 100, 10 ** 10)):
        if not (isinstance(d[k], list) and 1 <= len(d[k]) == n <= 12 and all(num(v, lo, hi) for v in d[k])):
            return f'{k}: 처음 몇 주의 숫자(판 크기와 목표가 같은 개수, 1~12개)'
    if any(b < a for a, b in zip(d['targets'], d['targets'][1:])):
        return '목표는 주가 갈수록 같거나 커야 한다'
    ch = d['chapters']
    if not (isinstance(ch, list) and 1 <= len(ch) <= 5 and all(isinstance(v, int) for v in ch) and ch == sorted(set(ch)) and ch[0] >= 1 and ch[-1] == d['finalWeek']):
        return '장 결산 주: 커지는 정수 1~5개, 마지막은 마지막 주와 같아야 한다'
    for k, lo, hi in (('kGrow', 1, 3), ('tRate', 1000, 10 ** 8), ('tRateGrow', 0, 1), ('bossMult', 1, 20), ('chapMult', 1, 50)):
        if not num(d[k], lo, hi):
            return f'{k}: {lo}~{hi} 사이 숫자'
    for k in ('boardSpan', 'boardSpanLate'):
        if not (isinstance(d[k], int) and 1 <= d[k] <= 13):
            return '판갈이 간격은 1~13주'
    if not (isinstance(d.get('winCap'), list) and 1 <= len(d['winCap']) <= 8 and all(num(v, 0.5, 1000) for v in d['winCap'])):
        return '한 방 상한: 장마다 목표의 몇 배인지(0.5~1000)'
    for k in ('startMoney', 'introWin'):
        if not num(d[k], 0, 10 ** 9):
            return f'{k}: 0 이상의 숫자'
    if not (isinstance(d['relicPrice'], dict) and set(d['relicPrice']) == {'c', 'r', 'l'} and all(num(v, 0, 10 ** 9) for v in d['relicPrice'].values())):
        return '유물 값: 일반 · 희귀 · 전설 숫자 셋'
    if not (isinstance(d['ticketNeed'], list) and len(d['ticketNeed']) == len(old['ticketNeed']) and all(isinstance(v, int) and 0 <= v <= 999 for v in d['ticketNeed'])):
        return '복권 칸 도장 수: 칸마다 0 이상의 정수'
    if not (isinstance(d['unlock'], dict) and set(d['unlock']) == set(old['unlock']) and all(isinstance(v, int) and 1 <= v <= 99 for v in d['unlock'].values())):
        return '개방 주차: 가게마다 1 이상의 정수(가게를 더하거나 빼지는 못한다)'
    if not (isinstance(d['memo'], dict) and all(isinstance(k, str) and isinstance(v, str) and len(v) <= 2000 for k, v in d['memo'].items())):
        return '메모는 글이어야 한다'
    return ''


def dump(d):
    rows = []
    for k in ORDER:
        rows.append(f' {json.dumps(k)}: {json.dumps(d[k], ensure_ascii=False)}')
    return HEAD + 'const FLOW = {\n' + ',\n'.join(rows) + '\n};\n'


def backups():
    if not os.path.isdir(BACKUP):
        return []
    return sorted((f for f in os.listdir(BACKUP) if f.endswith('.js')), reverse=True)


def save(d):
    os.makedirs(BACKUP, exist_ok=True)
    with open(FLOW, encoding='utf-8') as f:
        prev = f.read()
    with open(os.path.join(BACKUP, time.strftime('flow-%Y%m%d-%H%M%S.js')), 'w', encoding='utf-8') as f:
        f.write(prev)
    for old in backups()[KEEP:]:
        os.remove(os.path.join(BACKUP, old))
    tmp = FLOW + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(dump(d))
    os.replace(tmp, FLOW)


class H(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, fmt, *args):
        if self.command == 'POST' or (args and str(args[1] if len(args) > 1 else '').startswith(('4', '5'))):
            super().log_message(fmt, *args)

    def send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0]
        if path == '/api/flow':
            try:
                return self.send_json(200, {'flow': read_flow(), 'backups': backups()[:KEEP]})
            except Exception as e:
                return self.send_json(500, {'error': str(e)})
        if path.startswith('/tools/.flow-backup') or path.startswith('/.git'):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        path = self.path.split('?')[0]
        # 같은 컴퓨터의 이 페이지에서 온 요청만 받는다
        host = self.headers.get('Host', '')
        origin = self.headers.get('Origin')
        if origin and origin not in (f'http://{host}',):
            return self.send_json(403, {'error': '다른 곳에서 온 요청'})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if n > 200000:
                return self.send_json(413, {'error': '너무 크다'})
            body = json.loads(self.rfile.read(n).decode('utf-8') or '{}')
            if path == '/api/flow':
                old = read_flow()
                why = check(body, old)
                if why:
                    return self.send_json(400, {'error': why})
                save(body)
                return self.send_json(200, {'ok': True, 'backups': backups()[:KEEP]})
            if path == '/api/flow/restore':
                name = str(body.get('name', ''))
                if name not in backups():
                    return self.send_json(404, {'error': '그 백업이 없다'})
                with open(os.path.join(BACKUP, name), encoding='utf-8') as f:
                    m = FLOW_RE.search(f.read())
                d = json.loads(m.group(1))
                old = read_flow()
                d = {k: d.get(k, old[k]) for k in old}
                why = check(d, old)
                if why:
                    return self.send_json(400, {'error': '옛 백업의 꼴이 지금과 다르다 — ' + why})
                save(d)
                return self.send_json(200, {'ok': True, 'flow': d, 'backups': backups()[:KEEP]})
        except Exception as e:
            return self.send_json(500, {'error': str(e)})
        return self.send_json(404, {'error': '없는 주소'})


if __name__ == '__main__':
    port = int(next((a for a in sys.argv[1:] if a.isdigit()), 8778))
    srv = ThreadingHTTPServer(('127.0.0.1', port), H)
    print(f'럭키 위크: http://127.0.0.1:{port}/   흐름 편집기: http://127.0.0.1:{port}/tools/flow/', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
