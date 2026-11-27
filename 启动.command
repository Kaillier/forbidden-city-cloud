#!/bin/sh
# Finder 打开 .command 时，当前目录可能是用户的个人文件夹。
cd -P "$(dirname "$0")" || exit 1

if [ ! -f index.html ] || [ ! -f main/index.html ] || [ ! -f models/gugong.glb ]; then
    echo '请先完整解压「宫城漫游-整合版」，再双击与 index.html 放在一起的「启动.command」。' >&2
    exit 1
fi

echo '宫城漫游 · 整合版'
echo '游览时请保持此终端窗口打开，结束时按 Control+C 停止。'

# 优先使用 macOS 自带的 Ruby 和 WEBrick，整场演示可以离线运行。
if [ -x /usr/bin/ruby ] && /usr/bin/ruby -rwebrick -e '' >/dev/null 2>&1; then
    exec /usr/bin/ruby -rwebrick <<'RUBY'
$stdout.sync = true
options = {
  BindAddress: '127.0.0.1', DocumentRoot: Dir.pwd, AccessLog: [],
  Logger: WEBrick::Log.new($stderr, WEBrick::Log::WARN),
  MimeTypes: WEBrick::HTTPUtils::DefaultMimeTypes.merge(
    'js' => 'application/javascript', 'wasm' => 'application/wasm',
    'glb' => 'model/gltf-binary', 'webp' => 'image/webp')
}
begin
  server = WEBrick::HTTPServer.new(options.merge(Port: 8000))
rescue Errno::EADDRINUSE
  server = WEBrick::HTTPServer.new(options.merge(Port: 0))
end
%w[INT TERM HUP].each { |signal| trap(signal) { server.shutdown } }
url = "http://127.0.0.1:#{server.listeners.first.addr[1]}/"
puts "游览地址：#{url}"
system('/usr/bin/open', url)
server.start
RUBY
fi

# 兼容未提供 WEBrick、已安装 Python 3 的 Mac。
PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PATH
if command -v python3 >/dev/null 2>&1 && python3 -c 'from http.server import ThreadingHTTPServer' >/dev/null 2>&1; then
    exec python3 -u - <<'PY'
import errno
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import subprocess

try:
    server = ThreadingHTTPServer(('127.0.0.1', 8000), SimpleHTTPRequestHandler)
except OSError as error:
    if error.errno != errno.EADDRINUSE:
        raise
    server = ThreadingHTTPServer(('127.0.0.1', 0), SimpleHTTPRequestHandler)
with server:
    url = f'http://127.0.0.1:{server.server_port}/'
    print(f'游览地址：{url}')
    subprocess.run(['/usr/bin/open', url], check=False)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
fi

echo '此 Mac 需要安装 Python 3（https://www.python.org/downloads/macos/），安装后再双击启动文件。' >&2
exit 1
