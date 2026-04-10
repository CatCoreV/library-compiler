var fs = require("fs");
var path = require("path");

var buildConfig = process.argv[2];
if (!buildConfig) {
  console.error("Expected a build config file.");
  process.exit(1);
}
buildConfig = path.join(process.cwd(), buildConfig);
if (!fs.existsSync(buildConfig)) {
  console.error("Build config file not found.");
  process.exit(1);
}
try {
  buildConfig = require(buildConfig);
} catch {
  console.error("Invalid build config file.");
  process.exit(1);
}

// Bundle
function makeBundle(ext) {
  return buildConfig.files.filter(file => file.endsWith(ext)).map(file => {
    var part = fs.readFileSync(file).toString("utf-8");
    if (typeof buildConfig.patch == "function") {
      part = buildConfig.patch(part);
      if (buildConfig.logs) {
        console.log("Part patched.");
      }
    }
    return part;
  }).join("\n\n") || null;
}
var bundleJavaScript = makeBundle(".js");
var bundlePython = makeBundle(".py");
var bundlePHP = makeBundle(".php");
var bundleRuby = makeBundle(".rb");
if (buildConfig.logs) {
  console.log("Bundle completed.");
}

var compiled = Buffer.from(btoa(encodeURIComponent(JSON.stringify(Object.assign(buildConfig.metadata, {
  "code": [null, null, null, bundleJavaScript, bundlePython, bundlePHP, bundleRuby]
})))).split("").reverse().join(""));

// CatCore Library File Magic Signature
compiled = Buffer.concat([Buffer.from([0x62, 0x80, 0x62, 0x80, 0x04]), compiled]);
if (buildConfig.logs) {
  console.log("Added magic signature.");
}

fs.mkdirSync(path.dirname(buildConfig.result), {
  "recursive": true
});
fs.writeFileSync(buildConfig.result, compiled);
if (buildConfig.logs) {
  console.log("Done.");
}
