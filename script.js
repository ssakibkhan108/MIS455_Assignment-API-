var worldCountries = [];
var filteredCountries = [];

window.addEventListener("DOMContentLoaded", function () {
    loadWorldCountries();
});

function loadWorldCountries() {
    var statusMsg = document.getElementById("statusMsg");
    statusMsg.textContent = "Fetching all world countries...";

    Promise.all([
        fetch("https://countriesnow.space/api/v0.1/countries/flag/images").then(function (r) { return r.json(); }),
        fetch("https://countriesnow.space/api/v0.1/countries/capital").then(function (r) { return r.json(); }).catch(function () { return null; }),
        fetch("https://countriesnow.space/api/v0.1/countries/population").then(function (r) { return r.json(); }).catch(function () { return null; }),
        fetch("https://countriesnow.space/api/v0.1/countries/info?returns=currency,dialCode,iso2,iso3").then(function (r) { return r.json(); }).catch(function () { return null; })
    ])
    .then(function (results) {
        var flagRes = results[0];
        var capRes = results[1];
        var popRes = results[2];
        var infoRes = results[3];

        if (!flagRes || !Array.isArray(flagRes.data) || flagRes.data.length === 0) {
            throw new Error("No country list returned");
        }

        worldCountries = flagRes.data.map(function (entry) {
            var countryName = entry.name;

            var capEntry = (capRes && Array.isArray(capRes.data))
                ? capRes.data.find(function (c) { return c.name.toLowerCase() === countryName.toLowerCase(); })
                : null;

            var popEntry = (popRes && Array.isArray(popRes.data))
                ? popRes.data.find(function (p) { return p.country.toLowerCase() === countryName.toLowerCase(); })
                : null;

            var infoEntry = (infoRes && Array.isArray(infoRes.data))
                ? infoRes.data.find(function (inf) { return inf.name.toLowerCase() === countryName.toLowerCase(); })
                : null;

            var latestPopulation = "N/A";
            if (popEntry && Array.isArray(popEntry.populationCounts) && popEntry.populationCounts.length > 0) {
                var lastItem = popEntry.populationCounts[popEntry.populationCounts.length - 1];
                latestPopulation = Number(lastItem.value).toLocaleString();
            }

            return {
                name: countryName,
                flag: entry.flag || "",
                capital: (capEntry && capEntry.capital) ? capEntry.capital : "N/A",
                population: latestPopulation,
                currency: (infoEntry && infoEntry.currency) ? infoEntry.currency : "N/A",
                dialCode: (infoEntry && infoEntry.dialCode) ? "+" + infoEntry.dialCode : "N/A",
                iso2: entry.iso2 || (infoEntry && infoEntry.iso2) || "N/A",
                iso3: entry.iso3 || (infoEntry && infoEntry.iso3) || "N/A"
            };
        });

        display(worldCountries);
    })
    .catch(function () {
        statusMsg.textContent = "Unable to load world countries right now. Please check your internet connection.";
    });
}

function connect() {
    var searchTerm = document.getElementById("searchBox").value.trim().toLowerCase();
    var statusMsg = document.getElementById("statusMsg");
    var oldContent = document.getElementById("displayArea");

    if (searchTerm === "") {
        display(worldCountries);
        return;
    }

    var matches = worldCountries.filter(function (item) {
        return item.name.toLowerCase().indexOf(searchTerm) !== -1 ||
               item.capital.toLowerCase().indexOf(searchTerm) !== -1;
    });

    if (matches.length === 0) {
        oldContent.textContent = " ";
        statusMsg.textContent = "No result found for \"" + document.getElementById("searchBox").value.trim() + "\".";
        return;
    }

    display(matches);
}

function resetSearch() {
    document.getElementById("searchBox").value = "";
    display(worldCountries);
}

function display(data) {
    var oldContent = document.getElementById("displayArea");
    var statusMsg = document.getElementById("statusMsg");
    oldContent.textContent = " ";
    filteredCountries = data;
    statusMsg.textContent = "Showing " + data.length + " country result(s):";

    for (var i = 1; i <= data.length; i++) {
        var idx = i - 1;
        var country = data[idx];

        var newDiv = document.createElement("div");
        newDiv.classList.add("innerStyle");
        newDiv.innerHTML =
            "<img src=\"" + country.flag + "\" alt=\"Flag of " + country.name + "\">" +
            "<div class=\"card-info\">" +
                "<h3>" + country.name + "</h3>" +
                "<p><b>Capital:</b> " + country.capital + "</p>" +
                "<p><b>Population:</b> " + country.population + "</p>" +
                "<p><b>Currency:</b> " + country.currency + "</p>" +
            "</div>" +
            "<div class=\"btn-row\">" +
                "<button type=\"button\" class=\"btn-country\" onclick=\"showCountryDetails(" + idx + ")\">Country Info</button>" +
                "<button type=\"button\" class=\"btn-weather\" onclick=\"showWeatherDetails(" + idx + ")\">More Details</button>" +
            "</div>";

        oldContent.appendChild(newDiv);
    }
}

function showCountryDetails(index) {
    var country = filteredCountries[index];
    var modal = document.getElementById("infoModal");
    var modalContent = document.getElementById("modalContent");

    modal.style.display = "flex";
    modalContent.innerHTML =
        "<h2>" + country.name + "</h2>" +
        "<p style=\"color:#475569; margin-top:0.25rem;\">Country Overview</p>" +
        "<div class=\"modal-grid\">" +
            "<div class=\"modal-item\"><small>Capital</small><strong>" + country.capital + "</strong></div>" +
            "<div class=\"modal-item\"><small>Population</small><strong>" + country.population + "</strong></div>" +
            "<div class=\"modal-item\"><small>Currency</small><strong>" + country.currency + "</strong></div>" +
            "<div class=\"modal-item\"><small>Calling Code</small><strong>" + country.dialCode + "</strong></div>" +
            "<div class=\"modal-item\"><small>ISO2 Code</small><strong>" + country.iso2 + "</strong></div>" +
            "<div class=\"modal-item\"><small>ISO3 Code</small><strong>" + country.iso3 + "</strong></div>" +
        "</div>";
}

function showWeatherDetails(index) {
    var country = filteredCountries[index];
    var modal = document.getElementById("infoModal");
    var modalContent = document.getElementById("modalContent");
    var targetPlace = (country.capital && country.capital !== "N/A") ? country.capital : country.name;

    modal.style.display = "flex";
    modalContent.innerHTML = "<p>Fetching weather data for <b>" + targetPlace + ", " + country.name + "</b>...</p>";

    var geoUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(targetPlace) + "&count=1";

    fetch(geoUrl)
        .then(function (res) { return res.json(); })
        .then(function (geoData) {
            if (geoData.results && geoData.results.length > 0) {
                return {
                    lat: geoData.results[0].latitude,
                    lon: geoData.results[0].longitude,
                    place: geoData.results[0].name
                };
            }
            return fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(country.name) + "&count=1")
                .then(function (r) { return r.json(); })
                .then(function (cGeo) {
                    if (!cGeo.results || cGeo.results.length === 0) {
                        throw new Error("Location not found");
                    }
                    return {
                        lat: cGeo.results[0].latitude,
                        lon: cGeo.results[0].longitude,
                        place: cGeo.results[0].name
                    };
                });
        })
        .then(function (coords) {
            var weatherUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + coords.lat + "&longitude=" + coords.lon + "&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m";
            return fetch(weatherUrl)
                .then(function (res) { return res.json(); })
                .then(function (wData) {
                    return { weather: wData, place: coords.place };
                });
        })
        .then(function (payload) {
            var current = payload.weather.current;
            var units = payload.weather.current_units;

            modalContent.innerHTML =
                "<h2>Weather in " + payload.place + "</h2>" +
                "<p style=\"color:#475569; margin-top:0.25rem;\">Country: <b>" + country.name + "</b></p>" +
                "<div class=\"modal-grid\">" +
                    "<div class=\"modal-item\"><small>Temperature</small><strong>" + current.temperature_2m + " " + units.temperature_2m + "</strong></div>" +
                    "<div class=\"modal-item\"><small>Feels Like</small><strong>" + current.apparent_temperature + " " + units.apparent_temperature + "</strong></div>" +
                    "<div class=\"modal-item\"><small>Humidity</small><strong>" + current.relative_humidity_2m + units.relative_humidity_2m + "</strong></div>" +
                    "<div class=\"modal-item\"><small>Wind Speed</small><strong>" + current.wind_speed_10m + " " + units.wind_speed_10m + "</strong></div>" +
                "</div>";
        })
        .catch(function () {
            modalContent.innerHTML = "<p>Unable to load weather data for <b>" + country.name + "</b>.</p>";
        });
}

function closeModal() {
    document.getElementById("infoModal").style.display = "none";
}

document.getElementById("searchBox").addEventListener("keypress", function (event) {
    if (event.key === "Enter") {
        connect();
    }
});

window.onclick = function (event) {
    var modal = document.getElementById("infoModal");
    if (event.target === modal) {
        modal.style.display = "none";
    }
};