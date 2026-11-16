
"use strict";

// Assignment 12 - Content Management Systems Comparison

let cmsSystems = [];

// Get the HTML elements
const tableBody = document.getElementById("cms-table-body");
const searchInput = document.getElementById("cms-search");
const clearButton = document.getElementById("clear-search");
const resultsCount = document.getElementById("results-count");

// Load the external JSON file
async function loadCMSData() {
    try {
        const response = await fetch("data/cms.json");

        if (!response.ok) {
            throw new Error("Unable to load the CMS database.");
        }

        const data = await response.json();

        if (!Array.isArray(data.systems)) {
            throw new Error("Invalid CMS data format.");
        }

        cmsSystems = data.systems;

        renderTable(cmsSystems);

    } catch (error) {
        console.error("CMS loading error:", error);

        tableBody.replaceChildren();

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.className = "table-message";
        cell.textContent =
            "Unable to load CMS data. Please run the webpage through a web server.";

        row.appendChild(cell);
        tableBody.appendChild(row);

        resultsCount.textContent = "CMS data unavailable.";
    }
}

// Create a standard table cell
function createCell() {
    return document.createElement("td");
}

// Create a list of capabilities or limitations
function createList(items) {
    const list = document.createElement("ul");
    list.className = "cms-list";

    items.forEach(item => {
        const listItem = document.createElement("li");
        listItem.textContent = item;
        list.appendChild(listItem);
    });

    return list;
}

// Create technology stack information
function createTechnologyCell(technology) {
    const cell = createCell();

    const technologyItems = [
        ["Server", technology.server],
        ["Database", technology.database],
        ["Client", technology.client],
        ["Hosting", technology.hosting]
    ];

    technologyItems.forEach(([label, value]) => {
        const container = document.createElement("div");
        container.className = "tech-item";

        const heading = document.createElement("strong");
        heading.textContent = label + ":";

        const description = document.createElement("span");
        description.textContent = value;

        container.append(heading, description);
        cell.appendChild(container);
    });

    return cell;
}

// Create a safe external hyperlink
function createLink(name, url) {
    const link = document.createElement("a");

    link.textContent = name;
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    return link;
}

// Create the example website and research links
function createExampleCell(system) {
    const cell = createCell();

    const exampleHeading = document.createElement("strong");
    exampleHeading.textContent = "Example Website:";

    const exampleParagraph = document.createElement("p");

    const exampleLink = createLink(
        system.example.name,
        system.example.url
    );

    exampleLink.className = "example-link";

    exampleParagraph.appendChild(exampleLink);

    cell.append(exampleHeading, exampleParagraph);

    const sourcesContainer = document.createElement("div");
    sourcesContainer.className = "source-links";

    const sourcesHeading = document.createElement("strong");
    sourcesHeading.textContent = "Research Sources:";

    sourcesContainer.appendChild(sourcesHeading);

    system.sources.forEach(source => {
        const sourceLink = createLink(
            source.title,
            source.url
        );

        sourcesContainer.appendChild(sourceLink);
    });

    cell.appendChild(sourcesContainer);

    return cell;
}

// Dynamically generate one table row from JSON
function createCMSRow(system) {
    const row = document.createElement("tr");

    // Column 1: CMS name
    const nameCell = createCell();

    const name = document.createElement("strong");
    name.className = "cms-name";
    name.textContent = system.name;

    nameCell.appendChild(name);

    // Column 2: Produced/Sold by
    const supportCell = createCell();
    supportCell.textContent = system.support;

    // Column 3: Technology Base
    const technologyCell = createTechnologyCell(
        system.technology
    );

    // Column 4: Major Capabilities
    const capabilitiesCell = createCell();

    capabilitiesCell.appendChild(
        createList(system.capabilities)
    );

    // Column 5: Major Limitations
    const limitationsCell = createCell();

    limitationsCell.appendChild(
        createList(system.limitations)
    );

    // Column 6: Example Site
    const exampleCell = createExampleCell(system);

    row.append(
        nameCell,
        supportCell,
        technologyCell,
        capabilitiesCell,
        limitationsCell,
        exampleCell
    );

    return row;
}

// Render the comparison table
function renderTable(systems) {
    tableBody.replaceChildren();

    if (systems.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.className = "table-message";
        cell.textContent =
            "No content management systems match your search.";

        row.appendChild(cell);
        tableBody.appendChild(row);

    } else {
        systems.forEach(system => {
            const row = createCMSRow(system);
            tableBody.appendChild(row);
        });
    }

    resultsCount.textContent =
        "Showing " + systems.length +
        " of " + cmsSystems.length +
        " content management systems.";
}

// Search CMS data
function filterCMS() {
    const searchTerm = searchInput.value
        .trim()
        .toLowerCase();

    const filteredSystems = cmsSystems.filter(system => {
        const searchableText = [
            system.name,
            system.support,
            system.technology.server,
            system.technology.database,
            system.technology.client,
            system.technology.hosting,
            ...system.capabilities,
            ...system.limitations,
            system.example.name
        ].join(" ").toLowerCase();

        return searchableText.includes(searchTerm);
    });

    renderTable(filteredSystems);
}

// Search event
searchInput.addEventListener("input", filterCMS);

// Clear search event
clearButton.addEventListener("click", () => {
    searchInput.value = "";
    renderTable(cmsSystems);
    searchInput.focus();
});

// Start the application
loadCMSData();
