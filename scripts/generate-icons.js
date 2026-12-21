const fs = require("node:fs");
const path = require("node:path");

const pngToIcoModule = require("png-to-ico");
const pngToIco = pngToIcoModule.default || pngToIcoModule;

const pngPath = path.join(__dirname, "..", "assets", "logo.png");
const icoPath = path.join(__dirname, "..", "assets", "logo.ico");

async function generateIcon() {
    try {
        if (!fs.existsSync(pngPath)) {
            throw new Error("No se encuentra assets/logo.png");
        }

        const buffer = await pngToIco(pngPath);

        await fs.promises.writeFile(icoPath, buffer);

        console.log("Icono de Windows generado correctamente:");
        console.log(icoPath);

    } catch (error) {
        console.error("Error generando el icono:", error);
        process.exit(1);
    }
}

generateIcon();