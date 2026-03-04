import puppeteer, { Browser, Page } from "puppeteer";
import path from "path";

interface ConsultaResult {
    sucesso: boolean;
    cdStatus: "OK" | "ERRO";
    cdErro: string; // "000", "101", etc.
    dsErro: string;
    documento: string;
    tipo: "cpf" | "cnpj" | "desconhecido";
    dados?: Record<string, string>;
    tempoGastoMs: number;
}

// Catálogo de Erros
const CATALOGO_ERROS = {
    SUCESSO: { cd: "000", ds: "Sucesso" },
    DOC_INVALIDO: { cd: "101", ds: "Documento Inválido (Deve ter 11 ou 14 dígitos)" },
    FALHA_EXTRACAO: { cd: "102", ds: "Falha na Extração (Timeout ou Bloqueio)" },
    NAO_CONSTA: { cd: "103", ds: "Resultado Inexistente ou Consulta Inválida" },
    ERRO_INTERNO: { cd: "999", ds: "Erro Interno no Servidor" }
};

let browserInstance: Browser | null = null;

export async function getBrowserInstance(): Promise<Browser> {
    if (!browserInstance) {
        console.log("[Scraper] Inicializando nova instância do Puppeteer...");
        browserInstance = await puppeteer.launch({
            headless: true,
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-blink-features=AutomationControlled",
                "--disable-gpu",
            ],
        });
    }
    return browserInstance;
}

export async function closeBrowser() {
    if (browserInstance) {
        await browserInstance.close();
        browserInstance = null;
    }
}

export async function consultarSite(documento: string): Promise<ConsultaResult> {
    const t0 = Date.now();
    const doc = documento.replace(/\D/g, "");
    const tipo = doc.length === 11 ? "cpf" : doc.length === 14 ? "cnpj" : "desconhecido";

    if (tipo === "desconhecido") {
        return {
            sucesso: false,
            cdStatus: "ERRO",
            cdErro: CATALOGO_ERROS.DOC_INVALIDO.cd,
            dsErro: CATALOGO_ERROS.DOC_INVALIDO.ds,
            documento: doc,
            tipo,
            tempoGastoMs: Date.now() - t0,
        };
    }

    const browser = await getBrowserInstance();
    const page = await browser.newPage();

    try {
        await page.setRequestInterception(true);
        page.on("request", (req) => {
            const type = req.resourceType();
            if (["image", "media"].includes(type)) {
                req.abort();
            } else {
                req.continue();
            }
        });

        await page.evaluateOnNewDocument(() => {
            Object.defineProperty(navigator, "webdriver", { get: () => false });
            // @ts-ignore
            window.chrome = { runtime: {} };
            Object.defineProperty(navigator, "languages", { get: () => ["pt-BR", "pt", "en-US", "en"] });
        });

        await page.setUserAgent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
        );

        await page.goto("https://www.situacao-cadastral.com/", {
            waitUntil: "domcontentloaded",
            timeout: 20000,
        });

        await page.waitForSelector("#doc", { timeout: 10000 });
        await page.type("#doc", doc, { delay: 10 });
        await new Promise((r) => setTimeout(r, 800));

        console.log(`[Scraper] [${doc}] Submetendo formulário...`);
        await page.click("#consultar");

        try {
            await page.waitForFunction(() => {
                const txt = document.body.innerText;
                return txt.includes("Situação:") ||
                    txt.includes("Situação Cadastral:") ||
                    txt.includes("Consulta Inválida") ||
                    txt.includes("Tente novamente") ||
                    txt.includes("Não consta");
            }, { timeout: 10000 });
        } catch { }

        const scrapeResult = await page.evaluate((docParam) => {
            const result: Record<string, string> = {};
            const textoEl = document.getElementById("texto") || document.getElementById("corpo") || document.body;
            const fullText = textoEl.innerText.trim();

            if (fullText.includes("Consulta Inválida") || fullText.includes("Tente novamente") || fullText.includes("Erro") || fullText.includes("Não consta")) {
                return { errorType: "NAO_CONSTA" };
            }

            if (!fullText.includes("Situação:") && !fullText.includes("Situação Cadastral:")) {
                return { errorType: "FALHA_EXTRACAO" };
            }

            const lines = fullText.split("\n").map((l) => l.trim()).filter(Boolean);
            let cpfLineIdx = -1;
            let cnpjLineIdx = -1;
            let situacaoLineIdx = -1;

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];

                if (line.match(/\*{3}\.\d{3}\.\d{3}-\*{2}/)) {
                    result["cdCpf"] = line.replace(/\D/g, ""); // Sanitizado
                    cpfLineIdx = i;
                }
                if (line.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/)) {
                    result["cdCnpj"] = line.replace(/\D/g, ""); // Sanitizado
                    cnpjLineIdx = i;
                }

                if (line.includes("Situação:") || line.includes("Situação Cadastral:")) {
                    const extractedStatus = line.replace("Situação Cadastral:", "").replace("Situação:", "").trim();
                    if (!line.includes("Matriz:") && !line.includes("Filial:")) {
                        result["dsSituacao"] = extractedStatus;
                        situacaoLineIdx = i;
                    }
                }

                if (line.includes("Matriz:") || line.includes("Filial:")) {
                    const matchMixed = line.match(/(?:Matriz|Filial):\s*(.+?)\s*-\s*([A-Z]{2})\s+(.+)/i);
                    if (matchMixed) {
                        result["nmCidade"] = matchMixed[1].trim();
                        result["nmUfMatriz"] = matchMixed[2].toUpperCase().trim();
                        result["dsSituacao"] = matchMixed[3].replace(/Situação\s*Cadastral:\s*/i, "").replace(/Situação:\s*/i, "").trim();
                        situacaoLineIdx = i;
                    } else {
                        const matchLoc = line.match(/(?:Matriz|Filial):\s*(.+?)\s*-\s*([A-Z]{2})/i);
                        if (matchLoc) {
                            result["nmCidade"] = matchLoc[1].trim();
                            result["nmUfMatriz"] = matchLoc[2].toUpperCase().trim();
                        }
                    }
                }

                if (line.includes("Aberta em")) {
                    const matchDate = line.match(/(\d{2}\/\d{2}\/\d{4})/);
                    if (matchDate) result["dtAbertura"] = matchDate[1];
                }
                if (line.includes("Data da Inscrição:")) {
                    const matchDate = line.match(/(\d{2}\/\d{2}\/\d{4})/);
                    if (matchDate) result["dtInscricao"] = matchDate[1];
                }
            }

            const isCpf = cpfLineIdx !== -1;
            const nmKey = isCpf ? "nmPessoa" : "nmRazaoSocial";
            const h2 = document.querySelectorAll("h2")[0];
            if (h2 && h2.innerText && !h2.innerText.includes("Olá") && !h2.innerText.includes("Situação")) {
                result[nmKey] = h2.innerText.trim();
            }

            if (!result[nmKey]) {
                let docIdx = isCpf ? cpfLineIdx : cnpjLineIdx;
                if (docIdx !== -1 && situacaoLineIdx !== -1 && situacaoLineIdx > docIdx) {
                    for (let i = docIdx + 1; i < situacaoLineIdx; i++) {
                        if (lines[i] && lines[i].length > 2) {
                            result[nmKey] = lines[i].trim();
                            break;
                        }
                    }
                }
            }

            return { data: result };
        }, doc);

        if (scrapeResult.errorType) {
            const err = CATALOGO_ERROS[scrapeResult.errorType as keyof typeof CATALOGO_ERROS];
            return {
                sucesso: false,
                cdStatus: "ERRO",
                cdErro: err.cd,
                dsErro: err.ds,
                documento: doc,
                tipo,
                tempoGastoMs: Date.now() - t0,
            };
        }

        return {
            sucesso: true,
            cdStatus: "OK",
            cdErro: CATALOGO_ERROS.SUCESSO.cd,
            dsErro: CATALOGO_ERROS.SUCESSO.ds,
            documento: doc,
            tipo,
            dados: scrapeResult.data,
            tempoGastoMs: Date.now() - t0,
        };
    } catch (error: any) {
        return {
            sucesso: false,
            cdStatus: "ERRO",
            cdErro: CATALOGO_ERROS.ERRO_INTERNO.cd,
            dsErro: error.message,
            documento: doc,
            tipo,
            tempoGastoMs: Date.now() - t0,
        };
    } finally {
        await page.close().catch(() => { });
    }
}
