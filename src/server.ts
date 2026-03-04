import Fastify from "fastify";
import { consultarSite, closeBrowser } from "./scraper";

const fastify = Fastify({ logger: true });

// Função centralizada para processar a consulta
const handleConsulta = async (request: any, reply: any) => {
    // 1. Extração do documento (Body ou Query)
    const { doc } = (request.body as any) || (request.query as any) || {};

    if (!doc) {
        return reply.status(400).send({
            isSucess: false,
            cdStatus: "ERRO",
            cdErro: "101",
            dsErro: "O parâmetro 'doc' é obrigatório.",
        });
    }

    try {
        const resultado = await consultarSite(doc);

        // 2. Retorno padronizado
        return reply.send({
            isSucess: resultado.sucesso,
            cdStatus: resultado.cdStatus,
            cdErro: resultado.cdErro,
            dsErro: resultado.dsErro,
            nmDoc: resultado.tipo,
            cdDoc: resultado.documento,
            cdtempoGastoMs: resultado.tempoGastoMs,
            linDados: resultado.dados,
        });
    } catch (err: any) {
        fastify.log.error(err);
        return reply.status(500).send({
            isSucess: false,
            cdStatus: "ERRO",
            cdErro: "999",
            dsErro: "Erro interno no servidor.",
            details: err.message,
        });
    }
};

// Rota raiz "/" - Aceita GET (Health) e POST (Consulta)
fastify.get("/", async (request, reply) => {
    return {
        isSucess: true,
        cdStatus: "OK",
        cdErro: "000",
        nmDoc: "system",
        dsErro: "Wapi Online",
        version: "1.3.0"
    };
});

fastify.post("/", handleConsulta);

// Rota "/consulta" - Mantida como ALIAS direto (sem redirect) para evitar erros de status code
fastify.post("/consulta", handleConsulta);

// Inicialização segura
const startServer = async () => {
    try {
        await fastify.listen({ port: 3000, host: "0.0.0.0" });
        console.log("🚀 Wapi Corporativo Online em http://localhost:3000");

        const exitHandler = async () => {
            console.log("Encerrando recursos...");
            await closeBrowser();
            process.exit(0);
        };

        process.on("SIGINT", exitHandler);
        process.on("SIGTERM", exitHandler);
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};

startServer();
