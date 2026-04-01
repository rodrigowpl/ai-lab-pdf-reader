import "dotenv/config";
import neo4j from "neo4j-driver";
import { config } from "../src/config.js";

const driver = neo4j.driver(
  config.neo4j.url,
  neo4j.auth.basic(config.neo4j.username, config.neo4j.password),
);

const session = driver.session();

try {
  console.log("Dropping vector index...");
  await session.run(
    `DROP INDEX ${config.neo4j.indexName} IF EXISTS`,
  );

  console.log("Deleting all nodes...");
  const result = await session.run("MATCH (n) DETACH DELETE n");
  const counters = result.summary.counters.updates();
  console.log(`Deleted ${counters.nodesDeleted} nodes, ${counters.relationshipsDeleted} relationships.`);

  console.log("Done! Database is clean.");
} finally {
  await session.close();
  await driver.close();
}
