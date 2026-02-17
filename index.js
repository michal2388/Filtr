const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const fetch = require("node-fetch");

const TMDB_KEY = process.env.TMDB_API_KEY;

const manifest = {
    id: "org.cloud.tmdbfilter",
    version: "1.0.0",
    name: "TMDB Filter (Movies + Series)",
    description: "Filtr podle roku a hodnocení",
    types: ["movie", "series"],
    catalogs: [
        {
            type: "movie",
            id: "tmdb_movies",
            name: "Filtered Movies",
            extra: [
                { name: "year" },
                { name: "rating" }
            ]
        },
        {
            type: "series",
            id: "tmdb_series",
            name: "Filtered Series",
            extra: [
                { name: "year" },
                { name: "rating" }
            ]
        }
    ],
    resources: ["catalog"]
};

const builder = new addonBuilder(manifest);

builder.defineCatalogHandler(async ({ type, extra }) => {

    const yearMin = extra.year || 2015;
    const ratingMin = extra.rating || 7;

    const isMovie = type === "movie";
    const endpoint = isMovie ? "movie" : "tv";
    const dateField = isMovie ? "primary_release_date" : "first_air_date";

    const url = `https://api.themoviedb.org/3/discover/${endpoint}?api_key=${TMDB_KEY}&sort_by=vote_average.desc&vote_average.gte=${ratingMin}&${dateField}.gte=${yearMin}-01-01&vote_count.gte=200`;

    const response = await fetch(url);
    const data = await response.json();

    const metas = (data.results || []).map(item => ({
        id: `tmdb:${type}:${item.id}`,
        type: type,
        name: isMovie ? item.title : item.name,
        poster: item.poster_path
            ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
            : null,
        year: item.release_date || item.first_air_date
                ? parseInt((item.release_date || item.first_air_date).split("-")[0])
                : undefined
    }));

    return { metas };
});

const port = process.env.PORT || 7000;
serveHTTP(builder.getInterface(), { port });
