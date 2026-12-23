using System;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

internal static class Bootstrap
{
    internal static readonly string Root = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Keylith",
        typeof(Bootstrap).Module.ModuleVersionId.ToString("N"));

    [STAThread]
    static void Main(string[] args)
    {
        AppDomain.CurrentDomain.AssemblyResolve += (sender, request) =>
        {
            string name = new AssemblyName(request.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            using var stream = Resource(name + ".dll");
            using var buffer = new MemoryStream();
            stream.CopyTo(buffer);
            return Assembly.Load(buffer.ToArray());
        };
        try
        {
            Directory.CreateDirectory(Root);
            var loader = Path.Combine(Root, "WebView2Loader.dll");
            if (!File.Exists(loader))
            {
                var tmp = loader + Guid.NewGuid().ToString("N");
                using (var input = Resource("WebView2Loader.dll"))
                using (var output = File.Create(tmp)) input.CopyTo(output);
                try { File.Move(tmp, loader); }
                catch (IOException) when (File.Exists(loader)) { File.Delete(tmp); }
            }
            Studio.Run(args);
        }
        catch (Exception ex)
        {
            Environment.ExitCode = 1;
            if (args.Length > 0) LogSmokeError(ex);
            else MessageBox.Show(Language.Failure(ex, "Could not start Keylith. Check that Microsoft Edge WebView2 Runtime is installed."), "Keylith");
        }
    }

    internal static void LogSmokeError(Exception error)
    {
        var folder = Directory.CreateDirectory(Path.Combine("tests", "logs"));
        File.WriteAllText(Path.Combine(folder.FullName, "smoke-error.txt"), error.ToString());
    }

    internal static Stream Resource(string name) =>
        typeof(Bootstrap).Assembly.GetManifestResourceStream(name) ?? throw new FileNotFoundException(name);
}
