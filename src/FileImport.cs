using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

internal sealed partial class Studio
{
    private static readonly string[] FileTypes = {
        "MIDI (*.mid, *.midi)|*.mid;*.midi",
    };
    private static readonly string[] Patterns = FileTypes.SelectMany(t => t.Split('|')[1].Split(';')).ToArray();
    private readonly Dictionary<string, Func<Stream>> pendingFiles = new Dictionary<string, Func<Stream>>();
    private bool picking;

    private static OpenFileDialog CreatePicker()
    {
        return new OpenFileDialog
        {
            Title = Language.Text("Open MIDI"),
            Filter = FileTypes[0],
            FilterIndex = 1, Multiselect = true, CheckFileExists = true, AddExtension = false, RestoreDirectory = true
        };
    }

    private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
    {
        if (e.Source != Home) return;
        var json = e.WebMessageAsJson;
        if (json.StartsWith("\"language:", StringComparison.Ordinal) && json.EndsWith("\"", StringComparison.Ordinal))
            Language.Set(json.Substring(10, json.Length - 11), !smoke);
        else if (json == "\"midi-list\"") ListInputs();
        else if (json.StartsWith("\"midi:", StringComparison.Ordinal) && int.TryParse(json.Substring(6,json.Length-7),out int id))
            OpenInput(id);
        else if (json == "\"fullscreen\"") ToggleScreen();
        else if (json == "\"open-file\"" && !picking)
            BeginInvoke(new Action(OpenFiles));
        else if (e.WebMessageAsJson == "\"files-read\"") pendingFiles.Clear();
    }

    // Only the native picker supplies paths. The page gets single-use URLs
    // scoped to this WebView and never receives a filesystem path.
    private object SelectedFile(string name, Func<Stream> read)
    {
        string url = "https://keylith.example/import/" + Guid.NewGuid().ToString("N");
        pendingFiles.Add(url, read);
        return new { name, url };
    }

    private Stream TakeSelectedFile(string url)
    {
        if (!pendingFiles.TryGetValue(url, out var read)) return null;
        pendingFiles.Remove(url);
        try { return read(); }
        catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
    }

    private void SendSelection(object[] files)
    {
        var json = new System.Web.Script.Serialization.JavaScriptSerializer();
        view.CoreWebView2.PostWebMessageAsJson(json.Serialize(new { files }));
    }

    private sealed class ImportProblem : Exception
    {
        public ImportProblem(string message) : base(message) { }
    }

    private void OpenFiles()
    {
        if (picking || IsDisposed) return;
        picking = true;
        bool sent = false;
        try
        {
            using var picker = CreatePicker();
            if (picker.ShowDialog(this) != DialogResult.OK) return;
            var paths = picker.FileNames;
            if (paths.Length > 12) throw new ImportProblem(Language.Text("Open up to 12 scores at once."));
            foreach (var path in paths)
            {
                string ext = Path.GetExtension(path).ToLowerInvariant();
                if (!Patterns.Contains("*" + ext)) throw new ImportProblem(Language.Text("Choose a supported file type."));
                const int limit = 16;
                if (new FileInfo(path).Length > limit * 1000000L)
                    throw new ImportProblem(Language.Text("File too large") + " · " + limit + " MB");
            }
            SendSelection(paths.Select(path => SelectedFile(Path.GetFileName(path), () => File.OpenRead(path))).ToArray());
            sent = true;
        }
        catch (Exception ex)
        {
            if (!IsDisposed) MessageBox.Show(this, ex is ImportProblem ? ex.Message : Language.Failure(ex, "Could not open file"), Language.Text("Could not open file"));
        }
        finally
        {
            picking = false;
            if (!sent && !IsDisposed) view.CoreWebView2.PostWebMessageAsString("picker-closed");
        }
    }
}
