
import fs from "node:fs";

const source = "database/seeds";
const destination = "src/data/mock";

fs.mkdirSync(destination, { recursive: true });

function readCsv(filename) {
  const text = fs
    .readFileSync(`${source}/${filename}`, "utf8")
    .replace(/^\uFEFF/, "");

  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (char === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      row.push(value.trim());
      value = "";
    } else if (char === "\n" && !quoted) {
      row.push(value.trim());

      if (row.some(Boolean)) rows.push(row);

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (quoted) {
    throw new Error(`Unclosed quote in ${filename}`);
  }

  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);

  const headers = rows.shift();

  if (!headers) {
    throw new Error(`Empty CSV: ${filename}`);
  }

  return rows.map((values) => {
    if (values.length !== headers.length) {
      throw new Error(`Invalid row in ${filename}`);
    }

    return Object.fromEntries(
      headers.map((header, index) => [
        header,
        values[index],
      ])
    );
  });
}

function parseId(value) {
  const id = Number(value);

  if (!value || !Number.isSafeInteger(id) || id <= 0) {
    throw new Error(`Invalid ID: ${value}`);
  }

  return id;
}

function saveJson(filename, records) {
  fs.writeFileSync(
    `${destination}/${filename}`,
    JSON.stringify(records, null, 2),
    "utf8"
  );

  console.log(`${filename}: ${records.length} records`);
}

const teams = readCsv("team_cleaned.csv").map((row) => ({
  id: parseId(row.id),
  englishName: row.english_name,
  myanmarName: row.myanmar_name,
  netName: row.net_name,
}));

const leagues = readCsv("league_cleaned.csv").map((row) => ({
  id: parseId(row.id),
  englishName: row.english_name,
  myanmarName: row.myanmar_name,
}));

const relationships = readCsv(
  "team_and_league_cleaned.csv"
).map((row) => ({
  teamId: parseId(row.team_id),
  leagueId: parseId(row.league_id),
}));

const teamIds = new Set(teams.map((team) => team.id));
const leagueIds = new Set(leagues.map((league) => league.id));

if (teamIds.size !== teams.length ||
    leagueIds.size !== leagues.length) {
  throw new Error("Duplicate IDs found");
}

for (const relation of relationships) {
  if (!teamIds.has(relation.teamId) ||
      !leagueIds.has(relation.leagueId)) {
    throw new Error("Invalid team-league relationship");
  }
}

saveJson("team.json", teams);
saveJson("league.json", leagues);
saveJson("teamAndLeague.json", relationships);

console.log("Mock data conversion completed.");
