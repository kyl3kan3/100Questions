import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer } from "node:net";
import EmbeddedPostgres from "embedded-postgres";

let database;
let connection = process.env.TEST_DATABASE_URL;
try {
  if (!connection) {
    const server = createServer();
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;
    await new Promise(resolve => server.close(resolve));
    const directory = resolve(".codex", "postgres-tests", randomUUID());
    await mkdir(directory, { recursive: true });
    database = new EmbeddedPostgres({ databaseDir: directory, port, user: "postgres", password: randomUUID(), persistent: true, postgresFlags: ["-c", "listen_addresses=127.0.0.1"], onLog: () => {}, onError: () => {} });
    await database.initialise();
    await database.start();
    await database.createDatabase("100q_test_integration");
    const client = database.getPgClient("100q_test_integration", "127.0.0.1");
    connection = `postgresql://${client.user}:${client.password}@127.0.0.1:${port}/100q_test_integration`;
  }
  const url = new URL(connection);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) || !url.pathname.startsWith("/100q_test_")) throw new Error("Tests require a loopback database named 100q_test_*; production credentials are never used.");
  const child = spawn(process.execPath, ["node_modules/vitest/vitest.mjs", "run"], { stdio: "inherit", env: { ...process.env, TEST_DATABASE_URL: connection, INTEGRATION_TESTS: "1" } });
  process.exitCode = await new Promise((resolve, reject) => { child.on("error", reject); child.on("exit", code => resolve(code ?? 1)); });
} finally {
  if (database) await database.stop();
}
