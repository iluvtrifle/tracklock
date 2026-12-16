// netlify/functions/spotify-search.js
exports.handler = async (event) => {
  const q = event.queryStringParameters?.q;
  if (!q) {
    return { statusCode: 400, body: JSON.stringify({ error: "Missing search query" }) };
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Spotify environment variables not configured on Netlify" })
    };
  }

  try {
    // 1. Get a fresh Client Credentials token (no user login required)
    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "grant_type=client_credentials"
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return { statusCode: 500, body: JSON.stringify({ error: "Failed to get Spotify token" }) };
    }

    // 2. Search Spotify tracks
    const searchRes = await fetch(
      `https://api.spotify.com/v1/search?type=track&limit=8&q=${encodeURIComponent(q)}`,
      { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
    );
    const searchData = await searchRes.json();

    const tracks = (searchData.tracks?.items || []).map((t) => ({
      id: t.id,
      title: t.name,
      artist: t.artists.map((a) => a.name).join(", "),
      album: t.album.name,
      uri: t.uri
    }));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tracks })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
