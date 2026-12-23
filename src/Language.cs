using System;
using System.Collections.Generic;
using System.IO;

internal static class Language
{
    private static readonly string[] Codes = { "en", "pl", "de", "ru", "zh-Hans", "zh-Hant", "it", "es", "pt" };
    private static readonly string Preference = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Keylith", "language.txt");
    private static readonly Dictionary<string, string[]> Rows = new Dictionary<string, string[]>();
    private static int column;

    static Language()
    {
        column = Array.IndexOf(Codes, "en");
        try
        {
            using var reader = new StreamReader(Bootstrap.Resource("strings.txt"));
            string line;
            while ((line = reader.ReadLine()) != null)
            {
                var cells = line.Split('|');
                if (cells.Length == Codes.Length) Rows[cells[0]] = cells;
            }
            if (File.Exists(Preference)) Set(File.ReadAllText(Preference).Trim(), false);
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    public static void Set(string code, bool persist)
    {
        int i = Array.IndexOf(Codes, code);
        if (i < 0) return;
        column = i;
        if (!persist) return;
        try
        {
            if (!File.Exists(Preference) || File.ReadAllText(Preference) != code)
                File.WriteAllText(Preference, code);
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    public static string Text(string key) => Rows.TryGetValue(key, out var cells) ? cells[column] : key;

    public static string Failure(Exception error, string fallback)
    {
        if (error is FileNotFoundException || error is DirectoryNotFoundException) return Text("File not found.");
        if (error is UnauthorizedAccessException) return Text("Access denied. Check file permissions.");
        if (error is OutOfMemoryException) return Text("Operation failed.");
        return Text(fallback) + " (0x" + error.HResult.ToString("X8") + ")";
    }
}
