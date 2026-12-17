using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net.Http;
using System.Net.Sockets;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace JxOfflineLauncher;

internal static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new GameForm());
    }
}

internal sealed class GameForm : Form
{
    private readonly WebView2 _web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(11, 13, 14) };
    private readonly Label _status = new()
    {
        Dock = DockStyle.Fill,
        TextAlign = ContentAlignment.MiddleCenter,
        ForeColor = Color.FromArgb(230, 211, 156),
        BackColor = Color.FromArgb(11, 13, 14),
        Font = new Font("Segoe UI", 13f),
        Text = "Đang khởi động máy chủ VLTK Offline - Dũng Thạo..."
    };

    private Process? _nodeProc;
    private int _port = 8101;
    private bool _isFullscreen;
    private FormWindowState _prevState;
    private FormBorderStyle _prevBorder;
    private Rectangle _prevBounds;

    public GameForm()
    {
        Text = "VLTK Offline - Dũng Thạo";
        try
        {
            var exePath = Environment.ProcessPath ?? Application.ExecutablePath;
            if (!string.IsNullOrEmpty(exePath) && File.Exists(exePath))
                Icon = Icon.ExtractAssociatedIcon(exePath);
        }
        catch { }
        BackColor = Color.FromArgb(11, 13, 14);
        var wa = Screen.PrimaryScreen?.WorkingArea ?? new Rectangle(0, 0, 1920, 1080);
        ClientSize = new Size(Math.Min(1600, wa.Width), Math.Min(900, wa.Height - 32));
        MinimumSize = new Size(960, 600);
        StartPosition = FormStartPosition.CenterScreen;
        KeyPreview = true;

        Controls.Add(_web);
        Controls.Add(_status);
        _status.BringToFront();

        Load += async (_, _) => await InitAsync();
        FormClosing += (_, _) => StopServer();
        FormClosed += (_, _) => { StopServer(); Environment.Exit(0); };
        KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.F11)
            {
                ToggleFullscreen();
                e.Handled = true;
            }
        };
    }

    private void ToggleFullscreen()
    {
        if (!_isFullscreen)
        {
            _prevState = WindowState;
            _prevBorder = FormBorderStyle;
            _prevBounds = Bounds;
            FormBorderStyle = FormBorderStyle.None;
            WindowState = FormWindowState.Maximized;
            _isFullscreen = true;
        }
        else
        {
            FormBorderStyle = _prevBorder;
            WindowState = _prevState;
            if (_prevState == FormWindowState.Normal) Bounds = _prevBounds;
            _isFullscreen = false;
        }
    }

    private static string ResolveGameDir()
    {
        string dir = AppContext.BaseDirectory;
        if (File.Exists(Path.Combine(dir, "chay-game.js"))) return dir;
        string? cur = Directory.GetCurrentDirectory();
        if (File.Exists(Path.Combine(cur, "chay-game.js"))) return cur;
        return dir;
    }

    private static int PickPort(int preferred)
    {
        try
        {
            using var l = new TcpListener(System.Net.IPAddress.Loopback, preferred);
            l.Start();
            l.Stop();
            return preferred;
        }
        catch
        {
            using var l = new TcpListener(System.Net.IPAddress.Loopback, 0);
            l.Start();
            int p = ((System.Net.IPEndPoint)l.LocalEndpoint).Port;
            l.Stop();
            return p;
        }
    }

    private static async Task<bool> IsServerReady(int port)
    {
        using var http = new HttpClient { Timeout = TimeSpan.FromMilliseconds(900) };
        try
        {
            var r = await http.GetAsync($"http://127.0.0.1:{port}/api/trang-thai");
            return r.IsSuccessStatusCode;
        }
        catch
        {
            return false;
        }
    }

    private async Task InitAsync()
    {
        try
        {
            string gameDir = ResolveGameDir();
            string serverJs = Path.Combine(gameDir, "chay-game.js");
            if (!File.Exists(serverJs))
            {
                _status.Text = $"Không tìm thấy chay-game.js trong:\n{gameDir}";
                return;
            }

            // Nếu cổng 8101 đã có máy chủ Võ Lâm chạy sẵn thì dùng luôn, ngược lại tự chạy ngầm node.exe
            if (await IsServerReady(8101))
            {
                _port = 8101;
            }
            else
            {
                _port = PickPort(8101);
                string bundledNode = Path.Combine(gameDir, "node", "node.exe");
                string nodeExe = File.Exists(bundledNode) ? bundledNode : "node";
                var psi = new ProcessStartInfo
                {
                    FileName = nodeExe,
                    Arguments = $"\"{serverJs}\" {_port} --no-open",
                    WorkingDirectory = gameDir,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardError = true,
                    RedirectStandardOutput = true,
                };
                _nodeProc = Process.Start(psi);
                if (_nodeProc != null)
                {
                    _nodeProc.BeginOutputReadLine();
                    _nodeProc.BeginErrorReadLine();
                }

                bool ready = false;
                for (int i = 0; i < 60; i++)
                {
                    if (_nodeProc != null && _nodeProc.HasExited) break;
                    if (await IsServerReady(_port)) { ready = true; break; }
                    await Task.Delay(250);
                }
                if (!ready)
                {
                    _status.Text = "Không khởi động được máy chủ nội bộ (Node.js).\nKiểm tra lại thư mục node\\node.exe và chay-game.js.";
                    return;
                }
            }

            string userData = Path.Combine(gameDir, "du-lieu", "webview2");
            Directory.CreateDirectory(userData);
            var env = await CoreWebView2Environment.CreateAsync(null, userData);
            await _web.EnsureCoreWebView2Async(env);

            _web.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            _web.CoreWebView2.Settings.AreBrowserAcceleratorKeysEnabled = true;
            _web.CoreWebView2.Settings.IsStatusBarEnabled = false;
            _web.CoreWebView2.NavigationCompleted += (_, _) => { _status.Visible = false; };
            _web.CoreWebView2.WindowCloseRequested += (_, _) => QuitCompletely();
            _web.CoreWebView2.WebMessageReceived += (_, e) =>
            {
                try
                {
                    if (e.TryGetWebMessageAsString() == "exit-app") QuitCompletely();
                }
                catch { }
            };
            _web.CoreWebView2.Navigate($"http://127.0.0.1:{_port}/");
        }
        catch (Exception ex)
        {
            _status.Text = "Lỗi khởi động WebView2:\n" + ex.Message;
        }
    }

    private void QuitCompletely()
    {
        StopServer();
        try { _web.Dispose(); } catch { }
        try { Close(); } catch { }
        try { Application.Exit(); } catch { }
        Environment.Exit(0);
    }

    private void StopServer()
    {
        try
        {
            if (_nodeProc != null && !_nodeProc.HasExited)
            {
                _nodeProc.Kill(entireProcessTree: true);
                _nodeProc.Dispose();
                _nodeProc = null;
            }
        }
        catch { }
    }
}
