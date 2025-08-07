// ---------- 1. MongoDB Atlas Data API settings ----------
const ATLAS_DATA_API_URL = "https://data.mongodb-api.com/app/ruvjfxpg/endpoint/data/v1/action/findOne";
const ATLAS_API_KEY = "a17e467d-5923-401a-a70e-1981012deafd";
const DB_NAME = "projectS";
const COLLECTION_NAME = "premium_users";
const DATASOURCE = "Cluster0"; // default source name

// ---------- 2. JSON response helper ----------
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    }
  });
}

// ---------- 3. Cloudflare Worker handler ----------
export default {
  async fetch(request) {
    const { pathname, searchParams } = new URL(request.url);

    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return json({}, 204); // No Content
    }

    // Allow only /check path
    if (pathname !== "/check") {
      return json({ ok: false, message: "Not found" }, 404);
    }

    // Parse email from GET or POST
    let email =
      request.method === "GET"
        ? searchParams.get("email")
        : (await request.json().catch(() => ({}))).email;

    if (!email) {
      return json({ ok: false, message: "`email` is required" }, 400);
    }

    // ---------- 4. Perform query via Data API ----------
    try {
      const query = {
        dataSource: DATASOURCE,
        database: DB_NAME,
        collection: COLLECTION_NAME,
        filter: { email },
      };

      const apiResponse = await fetch(ATLAS_DATA_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": ATLAS_API_KEY,
        },
        body: JSON.stringify(query),
      });

      const result = await apiResponse.json();

      if (!result.document) {
        return json({ ok: false, message: "Email not found" }, 404);
      }

      return json({ ok: true, data: result.document });

    } catch (err) {
      return json({ ok: false, message: err.message || "Internal server error" }, 500);
    }
  }
};
