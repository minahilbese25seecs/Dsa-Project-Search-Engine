const $ = (id) => document.getElementById(id);

const bookmarkSVG =
    '<svg viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 3h14v22l-7-5-7 5V3Z"/></svg>';

const jobs = new Map();
const saved = new Set();

const experienceLevels = [
    "All listings",
    "Internship",
    "Entry level",
    "Associate",
    "Mid-Senior level",
    "Director",
    "Executive"
];

const experienceColors = {
    Internship: "#62bddb",
    "Entry level": "#e791ad",
    Associate: "#e4d265",
    "Mid-Senior level": "#e9dfef",
    Director: "#e7efdf",
    Executive: "#c8c6d6"
};

let storageKey;
let query = "";
let experience = "All listings";
let page = 1;
let savedOnly = false;

let suggestionIndex = -1;
let toastTimer;

let renderVersion = 0;
let detailVersion = 0;
let suggestionVersion = 0;

let searchController;
let detailController;
let suggestionController;
let suggestionTimer;


// ---------- HELPERS ----------

function el(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
        node.className = className;
    }

    if (text !== undefined) {
        node.textContent = text;
    }

    return node;
}

async function api(url, signal) {
    const response = await fetch(url, { signal });

    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
        throw new Error(
            `${url.split("?")[0]} returned HTTP ${response.status} instead of JSON. Check the Flask terminal.`
        );
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "The request failed. Please try again."
        );
    }

    return data;
}

function remember(postings) {
    postings.forEach((job) => {
        jobs.set(job.id, job);
    });

    while (jobs.size > 200) {
        jobs.delete(jobs.keys().next().value);
    }
}

function announce(text) {
    clearTimeout(toastTimer);

    $("toast").textContent = text;
    $("toast").classList.add("visible");

    toastTimer = setTimeout(() => {
        $("toast").classList.remove("visible");
    }, 2500);
}


// ---------- SAVED POSTINGS ----------

function saveButton(id) {
    const button = el("button", "bookmark");

    button.type = "button";
    button.dataset.save = id;
    button.innerHTML = bookmarkSVG;

    button.setAttribute(
        "aria-pressed",
        String(saved.has(id))
    );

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

        button.setAttribute(
            "aria-pressed",
            String(saved.has(id))
        );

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
        announce(
            "Your saved collection is full. Remove a posting first."
        );
        return;
    }

    if (removing) {
        saved.delete(id);
    } else {
        saved.add(id);
    }

    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify([...saved])
        );
    } catch {}

    syncBookmarks();

    if (savedOnly) {
        render();
    }

    const button = $("detail-save");

    if (button && Number(button.dataset.id) === id) {
        button.textContent = saved.has(id)
            ? "Saved to your collection"
            : "Save posting";
    }

    announce(
        removing
            ? "Posting removed from saved"
            : "Posting saved"
    );
}


// ---------- EXPERIENCE TABS ----------

$("categories").replaceChildren();

$("categories").setAttribute(
    "aria-label",
    "Browse by experience level"
);

for (const name of experienceLevels) {
    const button = el("button", "category", name);

    button.type = "button";

    button.setAttribute(
        "aria-pressed",
        String(name === experience)
    );

    button.onclick = () => {
        experience = name;
        page = 1;
        render();
    };

    $("categories").append(button);
}


// ---------- SEARCH ----------

function searchJobs(signal) {
    const params = new URLSearchParams({
        q: query,
        page,
        sort: $("sort").value
    });

    params.set(
    "semantic",
    String($("semantic-search").checked)
);

    if (experience !== "All listings") {
        params.set("experience", experience);
    }

    if ($("location").value) {
        params.set("location", $("location").value);
    }

    if ($("employment").value) {
        params.set("employment", $("employment").value);
    }

    if (savedOnly) {
        params.set("ids", [...saved].join(","));
    }

    return api(`/api/search?${params}`, signal);
}

function showMessage(title, message, retry = false) {
    const empty = el("div", "empty-state");

    empty.append(
        el("h2", "", title),
        el("p", "", message)
    );

    const button = el(
        "button",
        "outline-button",
        retry ? "Try again" : "Browse postings"
    );

    button.onclick = retry
        ? () => render()
        : resetView;

    empty.append(button);
    $("job-grid").replaceChildren(empty);
}

async function render() {
    const version = ++renderVersion;

    searchController?.abort();
    searchController = new AbortController();

    const grid = $("job-grid");

    grid.setAttribute("aria-busy", "true");
    grid.replaceChildren(
        el("p", "", "Loading postings…")
    );

    $("pagination").replaceChildren();

    document.body.classList.toggle(
        "results-mode",
        Boolean(query) || savedOnly
    );

    $("saved").classList.toggle("active", savedOnly);
    $("browse").classList.toggle("active", !savedOnly);

    $("results-heading").hidden = !(
        query ||
        savedOnly ||
        experience !== "All listings" ||
        $("location").value ||
        $("employment").value
    );

    $("results-title").textContent = savedOnly
        ? "Saved postings"
        : query
            ? `Results for “${query}”`
            : experience === "All listings"
                ? "Explore postings"
                : experience;

    $("results-total").textContent = "";

    document.querySelectorAll(
        "#categories .category"
    ).forEach((button, index) => {
        const active = experienceLevels[index] === experience;

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    });

    try {
        const data = await searchJobs(
            searchController.signal
        );

        if (version !== renderVersion) return;

        page = data.page;
        remember(data.results);

        $("results-total").textContent =
            `${data.total.toLocaleString()} posting${
                data.total === 1 ? "" : "s"
            }`;

        grid.replaceChildren();

        data.results.forEach((job, index) => {
            const style = index % 6 === 1
                ? " double"
                : index % 6 === 2 || index % 6 === 3
                    ? " filled"
                    : "";

            const card = el("article", "job-card" + style);

            card.dataset.experience = job.experience || "";

            card.append(
                el(
                    "div",
                    "eyebrow",
                    (job.experience || "Not specified").toUpperCase()
                )
            );

            const title = el(
                "button",
                "job-title",
                job.title
            );

            title.onclick = () => openPosting(job.id);

            const metadata = el("p", "job-company");

            metadata.append(
                document.createTextNode(job.company),
                el("span", "", "/"),
                document.createTextNode(job.location)
            );

            const bottom = el("div", "card-bottom");

            bottom.append(
                el("span", "employment-tag", job.type),
                saveButton(job.id)
            );

            card.append(
                title,
                metadata,
                el("p", "job-snippet", job.snippet),
                bottom
            );

            grid.append(card);
        });

        if (!data.total) {
            showMessage(
                savedOnly
                    ? "No saved postings here."
                    : "No matching postings.",
                "Try another keyword or clear your filters."
            );
        }

        if (data.total) {
            drawPagination(data.total_pages);
        }

        syncBookmarks();

    } catch (error) {
        if (
            version !== renderVersion ||
            error.name === "AbortError"
        ) {
            return;
        }

        $("results-heading").hidden = false;
        $("results-total").textContent =
            "Could not load postings.";

        showMessage(
            "Unable to load postings.",
            error.message,
            true
        );

    } finally {
        if (version === renderVersion) {
            grid.setAttribute("aria-busy", "false");
        }
    }
}


// ---------- PAGINATION ----------

function drawPagination(pages) {
    const target = $("pagination");

    function addButton(label, targetPage, disabled = false) {
        const isPageNumber = typeof label === "number";

        const button = el(
            "button",
            isPageNumber && targetPage === page ? "current" : "",
            String(label)
        );

        button.disabled = disabled;

        if (isPageNumber) {
            button.setAttribute(
                "aria-label",
                `Page ${targetPage}`
            );

            if (targetPage === page) {
                button.setAttribute("aria-current", "page");
            }
        }

        button.onclick = () => {
            page = targetPage;
            render();
            scrollListings();
        };

        target.append(button);
    }

    addButton("Previous", page - 1, page === 1);

    const visiblePages = [
        ...new Set([1, page - 1, page, page + 1, pages])
    ]
        .filter((value) => value >= 1 && value <= pages)
        .sort((a, b) => a - b);

    visiblePages.forEach((value, index) => {
        if (
            index &&
            value > visiblePages[index - 1] + 1
        ) {
            target.append(el("span", "", "…"));
        }

        addButton(value, value);
    });

    addButton("Next", page + 1, page === pages);
}

function scrollListings() {
    $("listings").scrollIntoView({
        behavior: "auto",
        block: "start"
    });
}

function resetView() {
    query = "";
    experience = "All listings";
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


// ---------- POSTING FORMATTING ----------

function formatSalary(job) {
    function amount(value) {
        if (
            value === "" ||
            value === null ||
            value === undefined
        ) {
            return null;
        }

        const result = Number(value);

        return Number.isFinite(result) && result > 0
            ? result
            : null;
    }

    const minimum = amount(job.min_salary);
    const maximum = amount(job.max_salary);
    const median = amount(job.med_salary);

    if (
        minimum === null &&
        maximum === null &&
        median === null
    ) {
        return "";
    }

    const display = (value) => value.toLocaleString(
        "en-US",
        { maximumFractionDigits: 2 }
    );

    let text;

    if (minimum !== null && maximum !== null) {
        text = minimum === maximum
            ? display(minimum)
            : `${display(minimum)}–${display(maximum)}`;

    } else if (minimum !== null) {
        text = `From ${display(minimum)}`;

    } else if (maximum !== null) {
        text = `Up to ${display(maximum)}`;

    } else {
        text = display(median);
    }

    const currency = String(job.currency || "").trim();

    const periods = {
        YEARLY: "year",
        MONTHLY: "month",
        HOURLY: "hour",
        WEEKLY: "week",
        DAILY: "day"
    };

    const period = periods[job.pay_period]
        || String(job.pay_period || "").toLowerCase();

    return (
        `${currency ? currency + " " : ""}${text}` +
        `${period ? " / " + period : ""}`
    );
}

function formatPosted(value) {
    const timestamp = Number(value);

    if (!Number.isFinite(timestamp) || timestamp <= 0) {
        return "";
    }

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC"
    }).format(date);
}


// ---------- OPEN POSTING ----------

async function openPosting(id) {
    const version = ++detailVersion;

    detailController?.abort();
    detailController = new AbortController();

    let job;

    try {
        job = await api(
            `/api/postings/${id}`,
            detailController.signal
        );

        if (version !== detailVersion) return;

        remember([job]);

    } catch (error) {
        if (error.name !== "AbortError") {
            announce(error.message);
        }

        return;
    }

    const level = job.experience || "";
    const company = job.company || "";
    const location = job.location || "";
    const workType = job.type || job.work_type || "";

    const content = $("posting-content");

    content.replaceChildren();

    content.style.setProperty(
        "--feature-accent",
        experienceColors[level] || "#e0dcd3"
    );

    const heading = el("header", "feature-heading");
    const headingText = el("div", "feature-heading-text");

    if (level) {
        headingText.append(
            el(
                "div",
                "feature-category",
                level.toUpperCase()
            )
        );
    }

    const title = el("h2", "", job.title);
    title.id = "detail-title";

    const metadata = [
        company,
        location,
        workType
    ].filter(Boolean).join(" / ");

   headingText.append(title);

    const stamp = el("div", "wanted-stamp");

    stamp.setAttribute("aria-hidden", "true");

    stamp.innerHTML = `
        <svg
            class="stamp-filter"
            xmlns="http://www.w3.org/2000/svg"
            width="0"
            height="0"
            aria-hidden="true"
        >
            <defs>
                <filter
                    id="worn-stamp-ink"
                    x="-5%"
                    y="-5%"
                    width="110%"
                    height="110%"
                    color-interpolation-filters="sRGB"
                >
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
        el("div", "wanted-role", job.title),
        el("div", "wanted-company", company)
    );

    stamp.append(stampInk);
    heading.append(headingText, stamp);

    const layout = el("div", "feature-layout");
    
   const article = el("div", "feature-article");

article.append(el("h3", "", "About the role"));

const text = (job.description || "").trim();

let introduction = "";
let remaining = "";

const paragraphs = text.split(/\r?\n\s*\r?\n/);

if (paragraphs.length > 1) {
    introduction = paragraphs[0];
    remaining = paragraphs.slice(1).join("\n\n");

} else if (text && typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter("en", {
        granularity: "sentence"
    });

    const sentences = Array.from(
        segmenter.segment(text),
        (item) => item.segment
    );

    introduction = sentences.slice(0, 2).join("");
    remaining = sentences.slice(2).join("");

} else {
    introduction = text;
}

article.append(
    el(
        "div",
        "feature-description feature-intro",
        introduction || "Full description is unavailable."
    )
);

if (remaining.trim()) {
    const columns = el("div", "feature-columns");

    remaining.split(/\r?\n\s*\r?\n/).forEach((paragraph) => {
        if (paragraph.trim()) {
            columns.append(
                el("p", "feature-column-text", paragraph.trim())
            );
        }
    });

    article.append(columns);
}

if (job.skills_desc && job.skills_desc.trim()) {
    const skills = el("details", "feature-skills");

    skills.append(
        el("summary", "", "Skills"),
        el(
            "div",
            "feature-skills-text",
            job.skills_desc.trim()
        )
    );

    article.append(skills);
}

    const facts = el("aside", "feature-facts");

    const postingFacts = [
        ["Company", company],
        ["Location", location],
        ["Employment", workType],
        ["Experience", level],
        ["Salary", formatSalary(job)],
        [
            "Remote",
            Number(job.remote_allowed) === 1
                ? "Remote allowed"
                : ""
        ],
        ["Posted", formatPosted(job.listed_time)]
    ];

    for (const [label, value] of postingFacts) {
        if (!value) continue;

        const fact = el("div", "feature-fact");
        const valueElement = el("p", "", value);

        if (label === "Experience") {
            valueElement.className = "feature-category-value";
        }

        fact.append(
            el("h3", "", label),
            valueElement
        );

        facts.append(fact);
    }

    layout.append(article, facts);

    const actions = el("div", "feature-actions");

    const save = el(
        "button",
        "feature-save",
        saved.has(id)
            ? "Saved to your collection"
            : "Save posting"
    );

    save.type = "button";
    save.id = "detail-save";
    save.dataset.id = id;
    save.onclick = () => toggleSave(id);

    actions.append(save);

    try {
        const url = new URL(
            job.url || job.job_posting_url
        );

        const validProtocol = (
            url.protocol === "https:" ||
            url.protocol === "http:"
        );

        const isLinkedIn = (
            url.hostname === "linkedin.com" ||
            url.hostname.endsWith(".linkedin.com")
        );

        if (validProtocol && isLinkedIn) {
            const link = el(
                "a",
                "feature-apply",
                "View on LinkedIn ↗"
            );

            link.href = url.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
const applicationTypes = {
    OffsiteApply: "External application",
    ComplexOnsiteApply: "LinkedIn application",
    SimpleOnsiteApply: "LinkedIn application"
};

const application = el("div", "feature-application");

const applicationType =
    applicationTypes[job.application_type]
    || job.application_type
    || "";

if (applicationType) {
    application.append(
        el("span", "feature-application-type", applicationType)
    );
}

application.append(link);
actions.append(application);
        }

    } catch {
        // Missing or invalid URL: no external-link button.
    }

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


// ---------- AUTOCOMPLETE ----------

function closeSuggestions() {
    clearTimeout(suggestionTimer);
    suggestionController?.abort();

    ++suggestionVersion;

    $("suggestions").hidden = true;

    $("query").setAttribute(
        "aria-expanded",
        "false"
    );

    $("query").removeAttribute(
        "aria-activedescendant"
    );

    suggestionIndex = -1;
}

function chooseSuggestion(word) {
    $("query").value = $("query").value.replace(
        /\S*$/,
        word
    );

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

                item.onclick = () => {
                    chooseSuggestion(word);
                };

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

    if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp"
    ) {
        event.preventDefault();

        const direction = event.key === "ArrowDown"
            ? 1
            : -1;

        suggestionIndex = (
            suggestionIndex + direction + items.length
        ) % items.length;

        items.forEach((item, index) => {
            const selected = index === suggestionIndex;

            item.classList.toggle("selected", selected);

            item.setAttribute(
                "aria-selected",
                String(selected)
            );
        });

        $("query").setAttribute(
            "aria-activedescendant",
            items[suggestionIndex].id
        );
    }

    if (
        event.key === "Enter" &&
        suggestionIndex >= 0
    ) {
        event.preventDefault();

        chooseSuggestion(
            items[suggestionIndex].textContent
        );
    }
});

$("query").addEventListener(
    "blur",
    closeSuggestions
);


// ---------- SEARCH CONTROLS ----------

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
    experience = "All listings";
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

    window.scrollTo({
        top: 0,
        behavior: "auto"
    });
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


// ---------- DATE AND FILTER OPTIONS ----------

$("edition-date").textContent = new Intl.DateTimeFormat(
    "en-GB",
    {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }
).format(new Date());

const newestOption = $("sort").querySelector(
    'option[value="newest"]'
);

if (newestOption) {
    newestOption.textContent = "Newest";
}

const sampleNote = document.querySelector(".footer-note");

if (
    sampleNote &&
    /fictional|sample/i.test(sampleNote.textContent)
) {
    sampleNote.remove();
}

async function loadFilters() {
    const data = await api("/api/filters");

    const filterOptions = [
        ["location", data.locations, "All locations"],
        ["employment", data.employment, "All types"]
    ];

    for (const [id, values, label] of filterOptions) {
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

        select.value = values.includes(previous)
            ? previous
            : "";
    }

    if (!storageKey) {
        storageKey = `searchspace-saved-${data.dataset_id}`;

        try {
            const stored = JSON.parse(
                localStorage.getItem(storageKey) || "[]"
            );

            if (Array.isArray(stored)) {
                stored
                    .filter(
                        (id) => Number.isInteger(id) && id >= 0
                    )
                    .slice(0, 1000)
                    .forEach((id) => saved.add(id));
            }

        } catch {}
    }

    syncBookmarks();
}

document.addEventListener("posting-added", async () => {
    try {
        await loadFilters();
        await resetView();

    } catch (error) {
        announce(error.message);
    }
});

async function start() {
    try {
        await loadFilters();
        await render();

    } catch (error) {
        showMessage(
            "Unable to load postings.",
            error.message
        );

        const retry = el(
            "button",
            "outline-button",
            "Try again"
        );

        retry.onclick = start;

        const empty = $("job-grid").querySelector(
            ".empty-state"
        );

        if (empty) {
            const oldButton = empty.querySelector("button");
            oldButton?.replaceWith(retry);
        }
    }
}

start();


// ---------- ADD POSTING WINDOW ----------

(() => {
    const dialog = $("add-posting-dialog");
    const form = $("add-posting-form");
    const openButton = $("add-posting-button");

    if (!dialog || !form || !openButton) {
        return;
    }

    const levelSelect = $("notice-category");
    const submit = $("publish-notice");
    const error = $("notice-error");

    if (!levelSelect || !submit || !error) {
        return;
    }

    levelSelect.name = "experience";

    const label = levelSelect
        .closest(".notice-field")
        ?.querySelector("label, span");

    if (label) {
        label.textContent = "EXPERIENCE";
    }

    levelSelect.replaceChildren();

    ["", ...experienceLevels.slice(1)].forEach((value) => {
        const option = el(
            "option",
            "",
            value || "Not specified"
        );

        option.value = value;
        levelSelect.append(option);
    });

    let busy = false;

    function updateExperienceColor() {
        levelSelect.style.color =
            experienceColors[levelSelect.value] || "#e0dcd3";
    }

    openButton.onclick = () => {
        error.hidden = true;

        if (!form.elements.posted_date.value) {
            const today = new Date();

            form.elements.posted_date.value = [
                today.getFullYear(),
                String(today.getMonth() + 1).padStart(2, "0"),
                String(today.getDate()).padStart(2, "0")
            ].join("-");
        }

        updateExperienceColor();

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

    levelSelect.onchange = updateExperienceColor;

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

        const posting = Object.fromEntries(
            new FormData(form)
        );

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

            const contentType = response.headers.get(
                "content-type"
            ) || "";

            if (!contentType.includes("application/json")) {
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

$("semantic-search").addEventListener("change", () => {
    page = 1;
    render();
});

document.getElementById("posting-file-form")
    .addEventListener("submit", async (event) => {
        event.preventDefault();

        const form = event.currentTarget;
        const button = form.querySelector("button");
        const message = form.querySelector(".upload-message");

        if (button.disabled || !form.reportValidity()) return;

        const body = new FormData(form);

        button.disabled = true;
        button.textContent = "Indexing…";
        message.textContent = "";

        try {
            const response = await fetch("/api/postings/upload", {
                method: "POST",
                body
            });

            const contentType =
                response.headers.get("content-type") || "";

            if (!contentType.includes("application/json")) {
                throw new Error(
                    `Upload route returned HTTP ${response.status}.`
                );
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Upload failed.");
            }

            message.textContent =
                `Added ${result.added.length} posting(s).`;

            form.reset();

            document.dispatchEvent(
                new CustomEvent("posting-added", {
                    detail: result
                })
            );

        } catch (error) {
            message.textContent = error.message;

        } finally {
            button.disabled = false;
            button.textContent = "Upload & index";
        }
    });