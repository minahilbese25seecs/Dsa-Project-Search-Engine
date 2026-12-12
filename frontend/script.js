// Actual postings are loaded from Flask.
const $ = (id) => document.getElementById(id);

const bookmarkSVG = `
    <svg viewBox="0 0 24 28" fill="none" stroke="currentColor"
         stroke-width="1.5" aria-hidden="true">
        <path d="M5 3h14v22l-7-5-7 5V3Z"/>
    </svg>
`;

const jobs = new Map();
const saved = new Set();

const categories = [
    "All listings",
    "Engineering",
    "Design",
    "Data",
    "Marketing",
    "Accounts"
];

const categoryColors = {
    Engineering: "#62bddb",
    Design: "#e791ad",
    Data: "#e4d265",
    Marketing: "#e9dfef",
    Accounts: "#e7efdf"
};

let query = "";
let category = "All listings";
let page = 1;
let savedOnly = false;
let storageKey;

let searchController;
let detailController;
let suggestionController;

let searchVersion = 0;
let detailVersion = 0;
let suggestionVersion = 0;

let suggestionIndex = -1;
let suggestionTimer;
let toastTimer;

function el(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

async function api(url, signal) {
    const response = await fetch(url, { signal });

    if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error(
            "Open this website through Flask at http://127.0.0.1:5000."
        );
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "The request failed.");
    }

    return data;
}

function remember(postings) {
    for (const posting of postings) {
        jobs.set(posting.id, posting);
    }

    // Keep a small cache instead of storing the full dataset in JavaScript.
    while (jobs.size > 200) {
        jobs.delete(jobs.keys().next().value);
    }
}

function announce(message) {
    clearTimeout(toastTimer);

    $("toast").textContent = message;
    $("toast").classList.add("visible");

    toastTimer = setTimeout(() => {
        $("toast").classList.remove("visible");
    }, 2500);
}

function saveButton(id) {
    const button = el("button", "bookmark");

    button.type = "button";
    button.dataset.save = id;
    button.innerHTML = bookmarkSVG;

    button.setAttribute("aria-pressed", String(saved.has(id)));

    button.setAttribute(
        "aria-label",
        `${saved.has(id) ? "Unsave" : "Save"} ${
            jobs.get(id)?.title || "posting"
        }`
    );

    button.onclick = () => toggleSave(id);

    return button;
}

function syncBookmarks() {
    document.querySelectorAll("[data-save]").forEach((button) => {
        const id = Number(button.dataset.save);

        button.setAttribute("aria-pressed", String(saved.has(id)));

        button.setAttribute(
            "aria-label",
            `${saved.has(id) ? "Unsave" : "Save"} ${
                jobs.get(id)?.title || "posting"
            }`
        );
    });

    $("saved-count").textContent = saved.size;
}

function toggleSave(id) {
    const removing = saved.has(id);

    if (!removing && saved.size >= 1000) {
        announce("Remove a saved posting before adding another.");
        return;
    }

    if (removing) {
        saved.delete(id);
    } else {
        saved.add(id);
    }

    try {
        if (storageKey) {
            localStorage.setItem(storageKey, JSON.stringify([...saved]));
        }
    } catch {}

    syncBookmarks();

    const button = $("detail-save");

    if (button && Number(button.dataset.id) === id) {
        button.textContent = saved.has(id)
            ? "Saved to your collection"
            : "Save posting";
    }

    if (savedOnly) {
        render();
    }

    announce(removing ? "Posting removed from saved" : "Posting saved");
}

$("categories").replaceChildren();

for (const name of categories) {
    const button = el("button", "category", name);

    button.type = "button";
    button.setAttribute("aria-pressed", String(name === category));

    button.onclick = () => {
        category = name;
        page = 1;
        render();
    };

    $("categories").append(button);
}

function searchJobs(signal) {
    const parameters = new URLSearchParams({
        q: query,
        page: String(page),
        sort: $("sort").value
    });

    if (category !== "All listings") {
        parameters.set("category", category);
    }

    if ($("location").value) {
        parameters.set("location", $("location").value);
    }

    if ($("employment").value) {
        parameters.set("employment", $("employment").value);
    }

    if (savedOnly) {
        parameters.set("ids", [...saved].join(","));
    }

    return api(`/api/search?${parameters}`, signal);
}

function showMessage(title, message, retry = false) {
    const container = el("div", "empty-state");

    container.append(
        el("h2", "", title),
        el("p", "", message)
    );

    const button = el(
        "button",
        "outline-button",
        retry ? "Try again" : "Browse postings"
    );

    button.onclick = retry
        ? () => initialize()
        : () => resetView();

    container.append(button);
    $("job-grid").replaceChildren(container);
}

async function render() {
    const version = ++searchVersion;

    searchController?.abort();
    searchController = new AbortController();

    const grid = $("job-grid");

    grid.setAttribute("aria-busy", "true");
    grid.replaceChildren(el("p", "", "Loading postings…"));

    $("pagination").replaceChildren();

    document.body.classList.toggle(
        "results-mode",
        Boolean(query) || savedOnly
    );

    $("saved").classList.toggle("active", savedOnly);
    $("browse").classList.toggle("active", !savedOnly);

    const filtered =
        query ||
        savedOnly ||
        category !== "All listings" ||
        $("location").value ||
        $("employment").value;

    $("results-heading").hidden = !filtered;

    $("results-title").textContent = savedOnly
        ? "Saved postings"
        : query
          ? `Results for “${query}”`
          : category === "All listings"
            ? "Explore postings"
            : category;

    $("results-total").textContent = "";

    document.querySelectorAll("#categories .category").forEach(
        (button, index) => {
            const active = categories[index] === category;

            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        }
    );

    try {
        const data = await searchJobs(searchController.signal);

        if (version !== searchVersion) {
            return;
        }

        page = data.page;
        remember(data.results);

        $("results-total").textContent =
            `${data.total.toLocaleString()} posting` +
            (data.total === 1 ? "" : "s");

        grid.replaceChildren();

        data.results.forEach((posting, index) => {
            const style =
                index % 6 === 1
                    ? " double"
                    : index % 6 === 2 || index % 6 === 3
                      ? " filled"
                      : "";

            const card = el("article", "job-card" + style);
            card.dataset.category = posting.category;

            card.append(
                el("div", "eyebrow", posting.category.toUpperCase())
            );

            const title = el("button", "job-title", posting.title);

            title.type = "button";
            title.onclick = () => openPosting(posting.id);

            const metadata = el("p", "job-company");

            metadata.append(
                document.createTextNode(posting.company),
                el("span", "", "/"),
                document.createTextNode(posting.location)
            );

            const bottom = el("div", "card-bottom");

            bottom.append(
                el("span", "employment-tag", posting.type),
                saveButton(posting.id)
            );

            card.append(
                title,
                metadata,
                el("p", "job-snippet", posting.snippet),
                bottom
            );

            grid.append(card);
        });

        if (data.total === 0) {
            showMessage(
                savedOnly ? "No saved postings here." : "No matching postings.",
                "Try another keyword or clear your filters."
            );
        } else {
            drawPagination(data.total_pages);
        }

        syncBookmarks();
    } catch (error) {
        if (
            version !== searchVersion ||
            error.name === "AbortError"
        ) {
            return;
        }

        $("results-heading").hidden = false;
        $("results-total").textContent = "Could not load postings.";

        showMessage(
            "Unable to load postings.",
            error.message,
            true
        );
    } finally {
        if (version === searchVersion) {
            grid.setAttribute("aria-busy", "false");
        }
    }
}

function drawPagination(totalPages) {
    const container = $("pagination");

    function addButton(label, targetPage, disabled = false) {
        const numbered = typeof label === "number";

        const button = el(
            "button",
            numbered && targetPage === page ? "current" : "",
            String(label)
        );

        button.disabled = disabled;

        if (numbered) {
            button.setAttribute("aria-label", `Page ${targetPage}`);

            if (targetPage === page) {
                button.setAttribute("aria-current", "page");
            }
        }

        button.onclick = () => {
            page = targetPage;
            render();
            scrollListings();
        };

        container.append(button);
    }

    addButton("Previous", page - 1, page === 1);

    const visiblePages = [
        ...new Set([1, page - 1, page, page + 1, totalPages])
    ]
        .filter((number) => number >= 1 && number <= totalPages)
        .sort((a, b) => a - b);

    visiblePages.forEach((number, index) => {
        if (index && number > visiblePages[index - 1] + 1) {
            container.append(el("span", "", "…"));
        }

        addButton(number, number);
    });

    addButton("Next", page + 1, page === totalPages);
}

function scrollListings() {
    $("listings").scrollIntoView({
        behavior: "auto",
        block: "start"
    });
}

function resetView() {
    query = "";
    category = "All listings";
    page = 1;
    savedOnly = false;

    $("query").value = "";
    $("clear").hidden = true;

    $("location").value = "";
    $("employment").value = "";
    $("sort").value = "relevance";

    closeSuggestions();

    return render();
}

async function openPosting(id) {
    const version = ++detailVersion;

    detailController?.abort();
    detailController = new AbortController();

    let posting;

    try {
        posting = await api(
            `/api/postings/${id}`,
            detailController.signal
        );

        if (version !== detailVersion) {
            return;
        }

        remember([posting]);
    } catch (error) {
        if (error.name !== "AbortError") {
            announce(error.message);
        }

        return;
    }

    const content = $("posting-content");
    content.replaceChildren();

    const postingCategory = posting.category || "";
    const company = posting.company || "";
    const location = posting.location || "";
    const workType = posting.type || "";

    content.style.setProperty(
        "--feature-accent",
        categoryColors[postingCategory] || "#e0dcd3"
    );

    const heading = el("header", "feature-heading");
    const headingText = el("div", "feature-heading-text");

    if (postingCategory) {
        headingText.append(
            el(
                "div",
                "feature-category",
                postingCategory.toUpperCase()
            )
        );
    }

    const title = el("h2", "", posting.title);
    title.id = "detail-title";

    headingText.append(
        title,
        el(
            "p",
            "feature-byline",
            [company, location, workType].filter(Boolean).join(" / ")
        )
    );

    const stamp = el("div", "wanted-stamp");
    stamp.setAttribute("aria-hidden", "true");

    stamp.innerHTML = `
        <svg class="stamp-filter"
             xmlns="http://www.w3.org/2000/svg"
             width="0" height="0" aria-hidden="true">
            <defs>
                <filter id="worn-stamp-ink"
                        x="-5%" y="-5%" width="110%" height="110%"
                        color-interpolation-filters="sRGB">
                    <feTurbulence
                        type="fractalNoise"
                        baseFrequency="0.65"
                        numOctaves="3"
                        seed="12"
                        result="noise"
                    />
                    <feColorMatrix
                        in="noise"
                        type="matrix"
                        values="
                            0 0 0 0 1
                            0 0 0 0 1
                            0 0 0 0 1
                            3 0 0 0 -0.65
                        "
                        result="ink"
                    />
                    <feComposite
                        in="SourceGraphic"
                        in2="ink"
                        operator="in"
                    />
                </filter>
            </defs>
        </svg>
    `;

    const stampInk = el("div", "wanted-stamp-ink");

    stampInk.append(
        el("div", "wanted-star", "★"),
        el("div", "wanted-word", "WANTED"),
        el("div", "wanted-role", posting.title),
        el("div", "wanted-company", company)
    );

    stamp.append(stampInk);
    heading.append(headingText, stamp);

    const layout = el("div", "feature-layout");
    const article = el("div", "feature-article");

    article.append(
        el("h3", "", "About the role"),
        el(
            "div",
            "feature-description",
            posting.description || "Full description is unavailable."
        )
    );

    for (const [label, items] of [
        ["Responsibilities", posting.tasks],
        ["Requirements", posting.requirements]
    ]) {
        if (!Array.isArray(items) || !items.length) {
            continue;
        }

        const section = el("section", "feature-section");
        const list = el("ul");

        items.forEach((item) => {
            list.append(el("li", "", item));
        });

        section.append(el("h3", "", label), list);
        article.append(section);
    }

    const facts = el("aside", "feature-facts");

    for (const [label, value] of [
        ["Company", company],
        ["Location", location],
        ["Employment", workType],
        ["Category", postingCategory]
    ]) {
        if (!value) {
            continue;
        }

        const fact = el("div", "feature-fact");
        const valueElement = el("p", "", value);

        if (label === "Category") {
            valueElement.className = "feature-category-value";
        }

        fact.append(el("h3", "", label), valueElement);
        facts.append(fact);
    }

    layout.append(article, facts);

    const actions = el("div", "feature-actions");

    const save = el(
        "button",
        "feature-save",
        saved.has(id) ? "Saved to your collection" : "Save posting"
    );

    save.type = "button";
    save.id = "detail-save";
    save.dataset.id = id;
    save.onclick = () => toggleSave(id);

    actions.append(save);

    try {
        const url = new URL(posting.url);

        if (url.protocol === "https:" || url.protocol === "http:") {
            const apply = el("a", "feature-apply", "Apply now ↗");

            apply.href = url.href;
            apply.target = "_blank";
            apply.rel = "noopener noreferrer";

            actions.append(apply);
        }
    } catch {}

    content.append(heading, layout, actions);

    const dialog = $("posting-dialog");

    if (!dialog.open) {
        dialog.showModal();
    }

    dialog.scrollTop = 0;
    document.body.classList.add("modal-open");
}

$("close-dialog").onclick = () => {
    $("posting-dialog").close();
};

$("posting-dialog").addEventListener("close", () => {
    ++detailVersion;
    detailController?.abort();
    document.body.classList.remove("modal-open");
});

$("posting-dialog").addEventListener("click", (event) => {
    if (event.target !== $("posting-dialog")) {
        return;
    }

    const bounds = event.target.getBoundingClientRect();

    if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
    ) {
        event.target.close();
    }
});

function closeSuggestions() {
    clearTimeout(suggestionTimer);
    suggestionController?.abort();

    ++suggestionVersion;
    suggestionIndex = -1;

    $("suggestions").hidden = true;
    $("query").setAttribute("aria-expanded", "false");
    $("query").removeAttribute("aria-activedescendant");
}

function chooseSuggestion(word) {
    $("query").value = $("query").value.replace(/\S*$/, word);

    closeSuggestions();

    $("query").focus();
    $("clear").hidden = false;
}

$("query").addEventListener("input", () => {
    $("clear").hidden = !$("query").value;

    closeSuggestions();

    const text = $("query").value;

    if (!text || /\s$/.test(text)) {
        return;
    }

    const version = suggestionVersion;

    suggestionTimer = setTimeout(async () => {
        suggestionController = new AbortController();

        try {
            const words = await api(
                `/autocomplete?q=${encodeURIComponent(text)}`,
                suggestionController.signal
            );

            if (
                version !== suggestionVersion ||
                document.activeElement !== $("query")
            ) {
                return;
            }

            const list = $("suggestions");
            list.replaceChildren();

            words.forEach((word, index) => {
                const item = el("li", "", word);

                item.id = `suggestion-${index}`;
                item.setAttribute("role", "option");
                item.setAttribute("aria-selected", "false");

                item.onpointerdown = (event) => {
                    event.preventDefault();
                };

                item.onclick = () => chooseSuggestion(word);

                list.append(item);
            });

            list.hidden = words.length === 0;

            $("query").setAttribute(
                "aria-expanded",
                String(words.length > 0)
            );
        } catch (error) {
            if (
                error.name !== "AbortError" &&
                version === suggestionVersion
            ) {
                closeSuggestions();
            }
        }
    }, 60);
});

$("query").addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeSuggestions();
    }

    const items = [...$("suggestions").children];

    if ($("suggestions").hidden || !items.length) {
        return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();

        const direction = event.key === "ArrowDown" ? 1 : -1;

        suggestionIndex =
            (suggestionIndex + direction + items.length) % items.length;

        items.forEach((item, index) => {
            const selected = index === suggestionIndex;

            item.classList.toggle("selected", selected);
            item.setAttribute("aria-selected", String(selected));
        });

        $("query").setAttribute(
            "aria-activedescendant",
            items[suggestionIndex].id
        );
    }

    if (event.key === "Enter" && suggestionIndex >= 0) {
        event.preventDefault();
        chooseSuggestion(items[suggestionIndex].textContent);
    }
});

$("query").addEventListener("blur", closeSuggestions);

$("search-form").onsubmit = (event) => {
    event.preventDefault();

    query = $("query").value.trim();
    savedOnly = false;
    page = 1;

    closeSuggestions();
    render();
    scrollListings();
};

$("clear").onclick = () => {
    $("query").value = "";
    $("clear").hidden = true;

    closeSuggestions();
    $("query").focus();

    if (query) {
        query = "";
        page = 1;
        render();
    }
};

$("browse").onclick = () => {
    resetView();
    scrollListings();
};

$("saved").onclick = () => {
    query = "";
    category = "All listings";
    page = 1;
    savedOnly = true;

    $("query").value = "";
    $("clear").hidden = true;

    $("location").value = "";
    $("employment").value = "";
    $("sort").value = "relevance";

    closeSuggestions();
    render();
    scrollListings();
};

document.querySelector(".wordmark").onclick = (event) => {
    event.preventDefault();

    resetView();
    window.scrollTo({ top: 0, behavior: "auto" });
};

$("filter-toggle").onclick = () => {
    const opening = $("filters").hidden;

    $("filters").hidden = !opening;
    $("filter-toggle").setAttribute(
        "aria-expanded",
        String(opening)
    );
};

["location", "employment", "sort"].forEach((id) => {
    $(id).onchange = () => {
        page = 1;
        render();
    };
});

$("reset-filters").onclick = () => {
    $("location").value = "";
    $("employment").value = "";
    $("sort").value = "relevance";

    page = 1;
    render();
};

$("edition-date").textContent = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
}).format(new Date());

const newestOption = $("sort").querySelector('option[value="newest"]');

if (newestOption) {
    newestOption.textContent = "Newest";
}

const sampleNote = document.querySelector(".footer-note");

if (sampleNote && /fictional|sample/i.test(sampleNote.textContent)) {
    sampleNote.remove();
}

async function loadFilters() {
    const data = await api("/api/filters");

    for (const [id, values, label] of [
        ["location", data.locations, "All locations"],
        ["employment", data.employment, "All types"]
    ]) {
        const select = $(id);
        const previous = select.value;

        const all = el("option", "", label);
        all.value = "";

        select.replaceChildren(all);

        values.forEach((value) => {
            const option = el("option", "", value);
            option.value = value;
            select.append(option);
        });

        select.value = values.includes(previous) ? previous : "";
    }

    if (!storageKey) {
        storageKey = `searchspace-saved-${data.dataset_id}`;

        try {
            const stored = JSON.parse(
                localStorage.getItem(storageKey) || "[]"
            );

            if (Array.isArray(stored)) {
                stored
                    .filter((id) => Number.isInteger(id) && id >= 0)
                    .slice(0, 1000)
                    .forEach((id) => saved.add(id));
            }
        } catch {}
    }

    syncBookmarks();
}

async function initialize() {
    try {
        await loadFilters();
        await render();
    } catch (error) {
        showMessage(
            "Unable to connect to Flask.",
            error.message,
            true
        );
    }
}

document.addEventListener("posting-added", async () => {
    try {
        await loadFilters();
        await resetView();
    } catch (error) {
        announce(error.message);
    }
});

// Existing Add Posting form.
// Publishing requires your backend's POST /api/postings route.
(() => {
    const dialog = $("add-posting-dialog");
    const form = $("add-posting-form");

    if (!dialog || !form) {
        return;
    }

    const categorySelect = $("notice-category");
    const submit = $("publish-notice");
    const error = $("notice-error");

    let busy = false;

    function updateCategoryColor() {
        categorySelect.style.color =
            categoryColors[categorySelect.value] || "#e0dcd3";
    }

    $("add-posting-button").onclick = () => {
        error.hidden = true;

        if (!form.elements.posted_date.value) {
            const today = new Date();

            form.elements.posted_date.value = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, "0"),
                String(today.getDate()).padStart(2, "0")
            ].join("-");
        }

        updateCategoryColor();
        dialog.showModal();
        document.body.classList.add("modal-open");
    };

    function closeForm() {
        if (!busy) {
            dialog.close();
        }
    }

    $("close-add-posting").onclick = closeForm;
    $("cancel-add-posting").onclick = closeForm;

    categorySelect.onchange = updateCategoryColor;

    dialog.addEventListener("cancel", (event) => {
        if (busy) {
            event.preventDefault();
        }
    });

    dialog.addEventListener("close", () => {
        document.body.classList.remove("modal-open");
    });

    form.onsubmit = async (event) => {
        event.preventDefault();

        if (busy || !form.reportValidity()) {
            return;
        }

        const posting = Object.fromEntries(new FormData(form));
        posting.views = Number(posting.views || 0);

        busy = true;
        submit.disabled = true;
        submit.textContent = "Publishing…";
        error.hidden = true;

        try {
            const response = await fetch("/api/postings", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(posting)
            });

            if (
                !response.headers
                    .get("content-type")
                    ?.includes("application/json")
            ) {
                throw new Error(
                    "Publishing is not connected to the backend yet."
                );
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "The posting could not be added."
                );
            }

            form.reset();
            dialog.close();

            document.dispatchEvent(
                new CustomEvent("posting-added", {
                    detail: result
                })
            );

            announce("Posting added successfully.");
        } catch (problem) {
            error.textContent = problem.message;
            error.hidden = false;
        } finally {
            busy = false;
            submit.disabled = false;
            submit.textContent = "Publish notice";
        }
    };
})();

initialize();