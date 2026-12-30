var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../dist"));
var contentTypes = new Dictionary<string,string> { [".html"]="text/html; charset=utf-8", [".css"]="text/css; charset=utf-8", [".js"]="text/javascript; charset=utf-8", [".png"]="image/png", [".svg"]="image/svg+xml", [".json"]="application/json" };
app.Run(async context => {
 var relative = Uri.UnescapeDataString(context.Request.Path.Value!.TrimStart('/'));
 if (string.IsNullOrWhiteSpace(relative)) relative = "index.html";
 var path = Path.GetFullPath(Path.Combine(root, relative));
 if (!path.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) && path != root) { context.Response.StatusCode=403; return; }
 if (!File.Exists(path)) { context.Response.StatusCode=404; return; }
 context.Response.ContentType = contentTypes.GetValueOrDefault(Path.GetExtension(path), "application/octet-stream");
 await context.Response.SendFileAsync(path);
});
app.Run("http://127.0.0.1:4174");
