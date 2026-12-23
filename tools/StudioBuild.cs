using System;
using System.IO;
using System.Linq;
using System.Reflection;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
public static class StudioBuild {
 public static void Run(string root){
 Func<string,string> path=s=>Path.Combine(root,s);
 var names=Directory.GetFiles(path("lib"),"*.dll").Select(Path.GetFileName).ToArray();
 var resources=names.Union(new[]{"strings.txt","Keylith.html"}).Select(n=>new ResourceDescription(n,
  ()=>File.OpenRead(path(n=="Keylith.html"?n:n=="strings.txt"?"src/"+n:"lib/"+n)),true)).ToArray();
 var refs="mscorlib System System.Core System.Windows.Forms System.Drawing System.IO.Compression System.IO.Compression.FileSystem System.Web.Extensions System.Xml Microsoft.CSharp System.Net.Http System.Runtime.Serialization".Split(' ').Select(n=>MetadataReference.CreateFromFile(@"C:\Windows\Microsoft.NET\Framework64\v4.0.30319\"+n+".dll")).ToList();
 foreach(var n in names.Where(x=>x.StartsWith("Microsoft.")))using(var stream=File.OpenRead(path("lib/"+n)))refs.Add(MetadataReference.CreateFromStream(stream));
 var trees=Directory.GetFiles(path("src"),"*.cs").Select(f=>CSharpSyntaxTree.ParseText(File.ReadAllText(f),path:f)).ToList();
 trees.Add(CSharpSyntaxTree.ParseText(@"using System.Reflection;
 [assembly:AssemblyTitle(""Keylith"")]
 [assembly:AssemblyProduct(""Keylith"")]
 [assembly:AssemblyVersion(""1.4.0.0"")]
 [assembly:AssemblyFileVersion(""1.4.0.0"")]
 [assembly:AssemblyInformationalVersion(""1.4.0+local"")]"));
 var c=CSharpCompilation.Create("Keylith",trees,refs,new CSharpCompilationOptions(OutputKind.WindowsApplication,optimizationLevel:OptimizationLevel.Release,platform:Platform.X64));
 using var ico=File.OpenRead(path("src/app.ico"));
 using var manifest=File.OpenRead(path("src/app.manifest"));
 using var win=c.CreateDefaultWin32Resources(true,false,manifest,ico);
 using var output=File.Create(path("Keylith.tmp"));
 var result=c.Emit(output,win32Resources:win,manifestResources:resources);
 foreach(var d in result.Diagnostics) Console.WriteLine(d);
 if(!result.Success)throw new Exception("Build failed");
 }
}
