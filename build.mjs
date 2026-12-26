import {build} from "esbuild";
await build({entryPoints:["src/main.js"],bundle:true,external:["obsidian"],format:"cjs",platform:"browser",target:"es2020",outfile:"main.js",legalComments:"linked",minify:true});
