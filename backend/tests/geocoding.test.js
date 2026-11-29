// Citation
// The code for validating addresses was generated with the help of ChatGPT.
// These transcripts https://chatgpt.com/share/6aff5c7d-c8a8-83ea-acc0-43c74591c29a, 
// https://chatgpt.com/share/6aff3e47-c2c8-83ea-917d-1db944c50533, https://chatgpt.com/share/6b03c209-21bc-83ea-bff8-52202ea3ca57,
// and https://chatgpt.com/share/6b0bc7ce-0880-83ea-bd9e-4bea5a81102a
// document the GenAI interaction that led to code in geocoding.js and geocoding.test.js.

// Run command: cd backend && node --test tests/geocoding.test.js

const { test } = require("node:test");
const assert = require("node:assert/strict");

const { geocodeAddress } = require("../services/geocoding");

const createGeoapifyResult = (overrides = {}) => ({
    street: "Main Street",
    city: "Miami",
    country: "United States",
    lat: 25.7617,
    lon: -80.1918,
    formatted: "Main Street, Miami, United States",
    result_type: "street",
    ...overrides,
    rank: {
        confidence: 0.95,
        confidence_street_level: 0.95,
        confidence_city_level: 0.95,
        confidence_building_level: 0.95,
        match_type: "full_match",
        ...overrides.rank,
    },
});

// Mock Geoapify responses.
const mockFetch = (t, geoapifyResults) => {
    const originalApiKey = process.env.GEOAPIFY_API_KEY;
    process.env.GEOAPIFY_API_KEY = "test-api-key";

    t.after(() => {
        if (originalApiKey === undefined) {
            delete process.env.GEOAPIFY_API_KEY;
        } else {
            process.env.GEOAPIFY_API_KEY = originalApiKey;
        }
    });

    const requests = [];

    t.mock.method(globalThis, "fetch", async (url, options) => {
        requests.push({ url: new URL(url), options });

        return {
            ok: true,
            json: async () => ({ results: geoapifyResults }),
        };
    });

    return requests;
};

const nullCoordinates = { latitude: null, longitude: null };
const expectedCoordinates = { latitude: 25.7617, longitude: -80.1918 };

test("accepts a valid street address without a house number", async (t) => {
    const requests = mockFetch(t, [createGeoapifyResult()]);

    const result = await geocodeAddress("Main Street, Miami, United States");

    assert.deepEqual(result, expectedCoordinates);
    assert.equal(requests.length, 1);
});

test("accepts a valid building address with a house number", async (t) => {
    mockFetch(t, [createGeoapifyResult({ result_type: "building", housenumber: "123" })]);

    const result = await geocodeAddress("123 Main Street, Miami, United States");

    assert.deepEqual(result, expectedCoordinates);
});

test("accepts a named amenity with sufficient confidence", async (t) => {
    mockFetch(t, [createGeoapifyResult({
        result_type: "amenity",
        name: "Example Park",
        rank: { confidence: 0.85, confidence_street_level: 0.95 },
    })]);

    const result = await geocodeAddress("Example Park, Miami, United States");

    assert.deepEqual(result, expectedCoordinates);
});

test("accepts a valid postcode result", async (t) => {
    mockFetch(t, [createGeoapifyResult({
        street: undefined,
        postcode: "33162",
        result_type: "postcode",
        rank: { confidence: 0.85, confidence_city_level: 0.95 },
    })]);

    const result = await geocodeAddress("33162, Miami, United States");

    assert.deepEqual(result, expectedCoordinates);
});

test("accepts a strong street match despite low overall confidence", async (t) => {
    mockFetch(t, [createGeoapifyResult({
        housenumber: "123",
        rank: { confidence: 0.50, confidence_street_level: 0.95 },
    })]);

    const result = await geocodeAddress("123 Main Street, Miami");

    assert.deepEqual(result, expectedCoordinates);
});

test("rejects results with low overall confidence", async (t) => {
    const requests = mockFetch(t, [createGeoapifyResult({
        rank: { confidence: 0.70, confidence_street_level: 0.95 },
    })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
    assert.equal(requests.length, 1);
});

test("rejects results with low component confidence", async (t) => {
    const requests = mockFetch(t, [createGeoapifyResult({
        rank: {
            confidence: 0.95,
            confidence_street_level: 0.85,
            confidence_city_level: 0.85,
            confidence_building_level: 0.85,
        },
    })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
    assert.equal(requests.length, 1);
});

test("rejects city-only locations", async (t) => {
    const requests = mockFetch(t, [createGeoapifyResult({
        street: undefined,
        result_type: "city",
    })]);

    const result = await geocodeAddress("Miami, United States");

    assert.deepEqual(result, nullCoordinates);
    assert.equal(requests.length, 1);
});

test("rejects results without a street or qualifying postcode", async (t) => {
    mockFetch(t, [createGeoapifyResult({ street: undefined, postcode: undefined })]);

    const result = await geocodeAddress("Some location");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects postcodes with unsupported result types", async (t) => {
    mockFetch(t, [createGeoapifyResult({
        street: undefined,
        postcode: "33162",
        result_type: "city",
    })]);

    const result = await geocodeAddress("33162, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects amenities without a name", async (t) => {
    await mockFetch(t, [createGeoapifyResult({
        street: undefined,
        result_type: "amenity",
        rank: { confidence: 0.95 },
    })]);

    assert.deepEqual(await geocodeAddress("Example Park"), {
        latitude: null,
        longitude: null,
    });
});

test("rejects amenities without sufficient confidence", async (t) => {
    mockFetch(t, [createGeoapifyResult({
        result_type: "amenity",
        name: "Example Park",
        rank: { confidence: 0.70, confidence_street_level: 0.95 },
    })]);

    const result = await geocodeAddress("Example Park, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects results without a city", async (t) => {
    mockFetch(t, [createGeoapifyResult({ city: undefined })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects results without a country", async (t) => {
    mockFetch(t, [createGeoapifyResult({ country: "" })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects results without a formatted address", async (t) => {
    mockFetch(t, [createGeoapifyResult({ formatted: "" })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects results with missing coordinates", async (t) => {
    mockFetch(t, [createGeoapifyResult({ lat: undefined })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("rejects results with invalid coordinates", async (t) => {
    mockFetch(t, [createGeoapifyResult({ lat: "invalid" })]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, nullCoordinates);
});

test("selects the first valid result when earlier results are invalid", async (t) => {
    mockFetch(t, [
        createGeoapifyResult({ street: undefined, result_type: "city" }),
        createGeoapifyResult({ lat: 25.8, lon: -80.2 }),
        createGeoapifyResult({ lat: 25.9, lon: -80.3 }),
    ]);

    const result = await geocodeAddress("Main Street, Miami");

    assert.deepEqual(result, { latitude: 25.8, longitude: -80.2 });
});

test("returns null coordinates when Geoapify finds no results", async (t) => {
    mockFetch(t, []);

    const result = await geocodeAddress("Unknown location");

    assert.deepEqual(result, nullCoordinates);
});

test("does not make API requests for empty addresses", async (t) => {
    const requests = mockFetch(t, []);

    const result = await geocodeAddress("   ");

    assert.deepEqual(result, nullCoordinates);
    assert.equal(requests.length, 0);
});

test("trims whitespace from the submitted address", async (t) => {
    const requests = mockFetch(t, [createGeoapifyResult()]);

    await geocodeAddress("  Main Street, Miami  ");

    assert.equal(requests[0].url.searchParams.get("text"), "Main Street, Miami");
});

test("sends the expected Geoapify request parameters", async (t) => {
    const requests = mockFetch(t, [createGeoapifyResult()]);

    await geocodeAddress("Main Street, Miami");

    const url = requests[0].url;

    assert.equal(url.hostname, "api.geoapify.com");
    assert.equal(url.pathname, "/v1/geocode/search");
    assert.equal(url.searchParams.get("format"), "json");
    assert.equal(url.searchParams.get("limit"), "5");
    assert.equal(url.searchParams.get("apiKey"), "test-api-key");
});

test("throws an error when the Geoapify request fails", async (t) => {
    const originalApiKey = process.env.GEOAPIFY_API_KEY;
    process.env.GEOAPIFY_API_KEY = "test-api-key";

    t.after(() => {
        if (originalApiKey === undefined) {
            delete process.env.GEOAPIFY_API_KEY;
        } else {
            process.env.GEOAPIFY_API_KEY = originalApiKey;
        }
    });

    t.mock.method(globalThis, "fetch", async () => ({ ok: false, status: 500 }));

    await assert.rejects(geocodeAddress("Main Street, Miami"), {
        message: "ADDRESS_VALIDATION_REQUEST_FAILED",
    });
});

test("throws an error when the Geoapify response cannot be parsed", async (t) => {
    const originalApiKey = process.env.GEOAPIFY_API_KEY;
    process.env.GEOAPIFY_API_KEY = "test-api-key";

    t.after(() => {
        if (originalApiKey === undefined) {
            delete process.env.GEOAPIFY_API_KEY;
        } else {
            process.env.GEOAPIFY_API_KEY = originalApiKey;
        }
    });

    t.mock.method(globalThis, "fetch", async () => ({
        ok: true,
        json: async () => { throw new Error("Invalid JSON"); },
    }));

    await assert.rejects(geocodeAddress("Main Street, Miami"), {
        message: "ADDRESS_VALIDATION_REQUEST_FAILED",
    });
});

test("throws an error when the Geoapify response has an invalid structure", async (t) => {
    const originalApiKey = process.env.GEOAPIFY_API_KEY;
    process.env.GEOAPIFY_API_KEY = "test-api-key";

    t.after(() => {
        if (originalApiKey === undefined) {
            delete process.env.GEOAPIFY_API_KEY;
        } else {
            process.env.GEOAPIFY_API_KEY = originalApiKey;
        }
    });

    t.mock.method(globalThis, "fetch", async () => ({
        ok: true,
        json: async () => ({ results: "invalid" }),
    }));

    await assert.rejects(geocodeAddress("Main Street, Miami"), {
        message: "ADDRESS_VALIDATION_REQUEST_FAILED",
    });
});

test("throws an error when the Geoapify API key is missing", async (t) => {
    const originalApiKey = process.env.GEOAPIFY_API_KEY;
    delete process.env.GEOAPIFY_API_KEY;

    t.after(() => {
        if (originalApiKey !== undefined) {
            process.env.GEOAPIFY_API_KEY = originalApiKey;
        }
    });

    await assert.rejects(geocodeAddress("Main Street, Miami"), {
        message: "ADDRESS_VALIDATION_REQUEST_FAILED",
    });
});