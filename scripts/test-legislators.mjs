import { loadLegislators, filterByChamber, filterByState, searchByName } from "../src/legislators.js";

async function main() {
  try {
    const legislators = await loadLegislators();
    console.log(`Loaded ${legislators.length} current legislators.`);

    const caSenators = filterByChamber(filterByState(legislators, "CA"), "senate");
    console.log(`CA Senators: ${caSenators.length}`);
    caSenators.slice(0, 5).forEach((l) => console.log(` - ${l.fullName} (${l.party})`));

    const smiths = searchByName(legislators, "Smith");
    console.log(`Legislators with 'Smith' in the name: ${smiths.length}`);
    smiths.slice(0, 5).forEach((l) => console.log(` - ${l.fullName} (${l.state}, ${l.chamber})`));
  } catch (err) {
    console.error("Error running sample queries:", err);
    process.exit(1);
  }
}

main();
