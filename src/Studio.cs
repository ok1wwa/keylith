using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed partial class Studio : Form
{
    private const string Home = "https://keylith.example/Keylith.html";
    private readonly WebView2 view = new WebView2 { Dock = DockStyle.Fill };
    private readonly bool smoke;

    internal static void Run(string[] args)
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(Bootstrap.Root);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Studio(Array.IndexOf(args, "--smoke-test") >= 0));
    }

    private Studio(bool smokeTest)
    {
        smoke = smokeTest;
        if (smoke) Environment.ExitCode = 1;
        Text = "Keylith";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(800, 560);
        Size = new Size(1366, 850);
        if (Screen.PrimaryScreen.WorkingArea.Width <= Width ||
            Screen.PrimaryScreen.WorkingArea.Height <= Height)
            WindowState = FormWindowState.Maximized;
        Controls.Add(view);
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            string profile = Path.Combine(Environment.GetFolderPath(
                Environment.SpecialFolder.LocalApplicationData), "Keylith",
                smoke ? "TestProfile" : "WebView2");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            if (IsDisposed) return;
            await view.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            var web = view.CoreWebView2;
            web.Settings.AreHostObjectsAllowed = false;
            web.Settings.IsZoomControlEnabled = false;
            web.Settings.IsPinchZoomEnabled = false;
            web.Settings.AreBrowserAcceleratorKeysEnabled = false;
            web.Settings.IsWebMessageEnabled = true;
            web.WebMessageReceived += OnWebMessage;
            web.NewWindowRequested += (s, a) => a.Handled = true;
            web.NavigationStarting += (s, a) => a.Cancel = a.Uri != Home;

            // Serve only the embedded page under a stable origin for local storage.
            web.AddWebResourceRequestedFilter("https://keylith.example/*",
                CoreWebView2WebResourceContext.All);
            web.WebResourceRequested += (s, a) =>
            {
                bool home = a.Request.Uri == Home;
                string resource = home ? "Keylith.html" : null;
                var stream = resource == null ? TakeSelectedFile(a.Request.Uri) : Assembly.GetExecutingAssembly().GetManifestResourceStream(resource);
                a.Response = env.CreateWebResourceResponse(stream ?? Stream.Null, stream != null ? 200 : 404,
                    stream != null ? "OK" : "Not Found", "Content-Type: " +
                    (home ? "text/html; charset=utf-8" : "application/octet-stream") + "\r\nCache-Control: no-store");
            };
            web.NavigationCompleted += async (s, a) =>
            {
                if (IsDisposed) return;
                try
                {
                    if (!a.IsSuccess) throw new Exception(a.WebErrorStatus.ToString());
                    view.Focus();
                    if (!smoke) return;
                    await SmokeTest(web);
                    Environment.ExitCode = 0;
                    BeginInvoke(new Action(Close));
                }
                catch (Exception ex) { Fail(ex); }
            };
            if (smoke)
                await web.AddScriptToExecuteOnDocumentCreatedAsync("localStorage.clear()");
            web.Navigate(Home);
        }
        catch (Exception ex) { Fail(ex); }
    }

    private bool fullscreen;
    private Rectangle previousBounds;
    private FormWindowState previousState;
    private void ToggleScreen()
    {
        if (!fullscreen)
        {
            previousState = WindowState;
            previousBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            Rectangle screen = Screen.FromControl(this).Bounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = screen;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = previousBounds;
            WindowState = previousState;
        }
        fullscreen = !fullscreen;
        view.CoreWebView2.PostWebMessageAsJson(fullscreen ? "{\"fullscreen\":true}" : "{\"fullscreen\":false}");
        view.Focus();
    }

    private void Fail(Exception error)
    {
        if (IsDisposed) return;
        Environment.ExitCode = 1;
        if (smoke) Bootstrap.LogSmokeError(error);
        else MessageBox.Show(this, Language.Failure(error, "Could not start Keylith. Check that Microsoft Edge WebView2 Runtime is installed."),
            Text, MessageBoxButtons.OK, MessageBoxIcon.Error);
        BeginInvoke(new Action(Close));
    }
}
