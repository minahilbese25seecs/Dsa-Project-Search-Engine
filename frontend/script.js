// Fictional postings for the design preview. Replace searchJobs() with your Flask API.
const jobs = [
    {
        id: 1,
        title: "Python Developer",
        company: "Northstar Labs",
        location: "Islamabad",
        category: "Engineering",
        type: "Full-time",
        skills: ["Python", "Flask", "SQL"],
        snippet: "Build useful tools with Python.",
        description:
            "Join a small engineering team building practical tools for everyday work. You will help design, develop, and maintain Python services with a focus on reliability and clear code.",
        tasks: [
            "Build backend services and REST APIs using Python and Flask.",
            "Work with designers and developers to ship useful features.",
            "Write tests, review code, and improve performance."
        ],
        requirements: [
            "Comfortable with Python and fundamental data structures.",
            "Experience with Git, SQL, and web application development.",
            "A thoughtful approach to debugging and collaboration."
        ],
        date: "2026-11-10"
    },
    {
        id: 2,
        title: "Product Designer",
        company: "Forma",
        location: "Islamabad",
        category: "Design",
        type: "Full-time",
        skills: ["Figma", "UX", "Prototyping"],
        snippet: "Shape intuitive, useful product experiences.",
        description:
            "Help make complex products easier to use. Work alongside a small team to research user needs, explore ideas, and design accessible interfaces.",
        tasks: [
            "Turn user needs into clear flows and prototypes.",
            "Design responsive interfaces and reusable components.",
            "Collaborate with engineering on implementation."
        ],
        requirements: [
            "A portfolio showing your process and visual judgment.",
            "Experience with Figma and interactive prototypes.",
            "An interest in accessibility and thoughtful interaction design."
        ],
        date: "2026-11-09"
    },
    {
        id: 3,
        title: "Data Analyst",
        company: "Meridian",
        location: "Islamabad",
        category: "Data",
        type: "Full-time",
        skills: ["Python", "SQL", "Analytics"],
        snippet: "Turn data into clear, actionable insights.",
        description:
            "Explore the questions behind the numbers. Help product and operations teams make better decisions through careful analysis and clear reporting.",
        tasks: [
            "Clean and investigate business datasets.",
            "Build reports and communicate meaningful findings.",
            "Check data quality and document your approach."
        ],
        requirements: [
            "Practical SQL and Python knowledge.",
            "A foundation in statistics and data visualization.",
            "Clear communication and attention to detail."
        ],
        date: "2026-11-08"
    },
    {
        id: 4,
        title: "Marketing Associate",
        company: "Bloom",
        location: "Islamabad",
        category: "Marketing",
        type: "Full-time",
        skills: ["Content", "Marketing", "Research"],
        snippet: "Support campaigns and growth initiatives.",
        description:
            "Bring useful products to new audiences through thoughtful content and campaigns. This role combines creative work, audience research, and performance analysis.",
        tasks: [
            "Support digital campaigns and editorial planning.",
            "Write clear content for different channels.",
            "Review results and suggest improvements."
        ],
        requirements: [
            "Strong writing and communication skills.",
            "An interest in marketing and audience research.",
            "Comfortable working with simple campaign metrics."
        ],
        date: "2026-11-07"
    },
    {
        id: 5,
        title: "Accounts Assistant",
        company: "Ledger & Co",
        location: "Islamabad",
        category: "Accounts",
        type: "Full-time",
        skills: ["Excel", "Accounting", "Finance"],
        snippet: "Assist with day-to-day accounts and reporting.",
        description:
            "Support accurate financial records and smooth daily operations. Work with a small finance team on invoices, reconciliations, and monthly reporting.",
        tasks: [
            "Maintain organized accounts and invoice records.",
            "Assist with reconciliations and monthly reporting.",
            "Check supporting documents for accuracy."
        ],
        requirements: [
            "Basic accounting knowledge.",
            "Comfortable using spreadsheets.",
            "Careful handling of records and deadlines."
        ],
        date: "2026-11-06"
    },
    {
        id: 6,
        title: "Backend Engineer",
        company: "Crest",
        location: "Islamabad",
        category: "Engineering",
        type: "Full-time",
        skills: ["Python", "APIs", "SQL"],
        snippet: "Build and maintain reliable, scalable services.",
        description:
            "Design reliable services that support a growing digital product. Contribute to API design, database access, and performance improvements.",
        tasks: [
            "Develop backend APIs and service integrations.",
            "Improve reliability and database performance.",
            "Document design choices and review code."
        ],
        requirements: [
            "Experience with Python and SQL.",
            "An understanding of testing and API design.",
            "Comfortable collaborating through Git."
        ],
        date: "2026-11-05"
    },
    {
        id: 7,
        title: "Software Intern",
        company: "Northstar",
        location: "Remote",
        category: "Engineering",
        type: "Internship",
        skills: ["Python", "JavaScript", "Git"],
        snippet: "Work with an engineering team on real projects.",
        description:
            "Start your software career with practical experience and regular feedback. Work on small features and learn the habits behind maintainable software.",
        tasks: [
            "Implement small features with guidance.",
            "Write tests and investigate bugs.",
            "Share progress and participate in code reviews."
        ],
        requirements: [
            "Basic Python or JavaScript knowledge.",
            "An interest in problem solving.",
            "Willingness to ask questions and learn."
        ],
        date: "2026-11-04"
    },
    {
        id: 8,
        title: "UI/UX Designer",
        company: "Forma Studio",
        location: "Remote",
        category: "Design",
        type: "Contract",
        skills: ["Figma", "UX", "Design"],
        snippet: "Design clear, accessible web experiences.",
        description:
            "Improve the way people use everyday digital tools. Explore interface ideas, test prototypes, and deliver considered visual designs.",
        tasks: [
            "Create user flows and interface prototypes.",
            "Improve layouts based on feedback.",
            "Prepare clear design specifications."
        ],
        requirements: [
            "Experience with Figma.",
            "A portfolio of interface or interaction design.",
            "Knowledge of responsive design."
        ],
        date: "2026-11-03"
    },
    {
        id: 9,
        title: "Business Analyst",
        company: "Meridian",
        location: "Lahore",
        category: "Data",
        type: "Full-time",
        skills: ["Excel", "Analytics", "Research"],
        snippet: "Connect business questions with useful evidence.",
        description:
            "Work across teams to understand processes and identify improvements. Translate observations into clear requirements and practical recommendations.",
        tasks: [
            "Gather requirements and map existing processes.",
            "Investigate trends and prepare short reports.",
            "Communicate findings to the team."
        ],
        requirements: [
            "Strong analytical and communication skills.",
            "Comfortable with spreadsheets.",
            "A structured approach to research."
        ],
        date: "2026-11-02"
    },
    {
        id: 10,
        title: "Content Strategist",
        company: "Bloom",
        location: "Karachi",
        category: "Marketing",
        type: "Contract",
        skills: ["Writing", "Content", "Marketing"],
        snippet: "Make complex ideas clear and useful.",
        description:
            "Plan and create helpful content for a growing audience. Bring together research, writing, and editorial judgment.",
        tasks: [
            "Plan content around audience needs.",
            "Write and edit articles and campaign material.",
            "Review what performs well and refine the plan."
        ],
        requirements: [
            "Clear writing and editing skills.",
            "Comfortable researching unfamiliar topics.",
            "Experience managing an editorial schedule."
        ],
        date: "2026-11-01"
    },
    {
        id: 11,
        title: "Finance Associate",
        company: "Ledger & Co",
        location: "Lahore",
        category: "Accounts",
        type: "Full-time",
        skills: ["Finance", "Excel", "Accounting"],
        snippet: "Bring accuracy and clarity to financial reporting.",
        description:
            "Help maintain accurate financial information and useful reports. Support day-to-day finance operations with a careful, organized approach.",
        tasks: [
            "Prepare schedules and supporting financial records.",
            "Assist with reconciliations and reporting.",
            "Work with colleagues to resolve discrepancies."
        ],
        requirements: [
            "A foundation in accounting or finance.",
            "Spreadsheet skills and attention to detail.",
            "Clear communication and organization."
        ],
        date: "2026-10-31"
    },
    {
        id: 12,
        title: "Frontend Developer",
        company: "Crest",
        location: "Karachi",
        category: "Engineering",
        type: "Full-time",
        skills: ["JavaScript", "HTML", "CSS"],
        snippet: "Build thoughtful, responsive web interfaces.",
        description:
            "Create interfaces that are fast, accessible, and comfortable to use. Work with designers and backend engineers to bring features to life.",
        tasks: [
            "Build responsive interfaces with HTML, CSS, and JavaScript.",
            "Connect pages to backend APIs.",
            "Improve accessibility and browser performance."
        ],
        requirements: [
            "Knowledge of JavaScript and browser fundamentals.",
            "An understanding of responsive CSS.",
            "Experience using Git."
        ],
        date: "2026-10-30"
    },
    {
        id: 13,
        title: "Data Science Intern",
        company: "Meridian",
        location: "Remote",
        category: "Data",
        type: "Internship",
        skills: ["Python", "Statistics", "Data"],
        snippet: "Explore datasets and learn through experimentation.",
        description:
            "Gain hands-on experience exploring data and testing ideas. Work with mentors to communicate results and document what you learn.",
        tasks: [
            "Explore and clean datasets with Python.",
            "Support experiments and visualizations.",
            "Document findings in clear language."
        ],
        requirements: [
            "Basic Python and statistics knowledge.",
            "Curiosity and careful analytical thinking.",
            "A willingness to learn from feedback."
        ],
        date: "2026-10-29"
    }
];
const $ = (id) => document.getElementById(id);
const bookmarkSVG =
    '<svg viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 3h14v22l-7-5-7 5V3Z"/></svg>';
let stored = [];
try {
    stored = JSON.parse(localStorage.getItem("searchspace-edition-saved") || "[]");
} catch {}
const saved = new Set(Array.isArray(stored) ? stored.filter((id) => jobs.some((j) => j.id === id)) : []);
let query = "",
    category = "All listings",
    page = 1,
    savedOnly = false,
    suggestionIndex = -1,
    toastTimer;
const pageSize = 6;
function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
}
function announce(text) {
    clearTimeout(toastTimer);
    $("toast").textContent = text;
    $("toast").classList.add("visible");
    toastTimer = setTimeout(() => $("toast").classList.remove("visible"), 2000);
}
function saveButton(id) {
    const j = jobs.find((j) => j.id === id);
    const b = el("button", "bookmark");
    b.dataset.save = id;
    b.innerHTML = bookmarkSVG;
    b.setAttribute("aria-pressed", String(saved.has(id)));
    b.setAttribute("aria-label", `${saved.has(id) ? "Unsave" : "Save"} ${j.title}`);
    b.onclick = () => toggleSave(id);
    return b;
}
function syncBookmarks() {
    document.querySelectorAll("[data-save]").forEach((b) => {
        const id = Number(b.dataset.save);
        b.innerHTML = bookmarkSVG;
        b.setAttribute("aria-pressed", String(saved.has(id)));
        b.setAttribute("aria-label", `${saved.has(id) ? "Unsave" : "Save"} ${jobs.find((j) => j.id === id).title}`);
        b.onclick = () => toggleSave(id);
    });
    $("saved-count").textContent = saved.size;
}
function toggleSave(id) {
    const removing = saved.has(id);
    removing ? saved.delete(id) : saved.add(id);
    try {
        localStorage.setItem("searchspace-edition-saved", JSON.stringify([...saved]));
    } catch {}
    syncBookmarks();
    if (savedOnly) render();
    const btn = $("detail-save");
    if (btn && Number(btn.dataset.id) === id)
        btn.textContent = saved.has(id) ? "Saved to your collection" : "Save posting";
    announce(removing ? "Posting removed from saved" : "Posting saved");
}
const categories = ["All listings", "Engineering", "Design", "Data", "Marketing", "Accounts"];
for (const name of categories) {
    const b = el("button", "category", name);
    b.setAttribute("aria-pressed", String(name === category));
    b.onclick = () => {
        category = name;
        page = 1;
        render();
    };
    $("categories").append(b);
}
// Temporary local matching for the design preview. The production backend supplies ranked results.
function searchJobs() {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    let matches = jobs.filter(
        (j) =>
            (!savedOnly || saved.has(j.id)) &&
            (category === "All listings" || j.category === category) &&
            (!$("location").value || j.location === $("location").value) &&
            (!$("employment").value || j.type === $("employment").value) &&
            tokens.every((t) =>
                [j.title, j.company, j.location, j.category, j.description, ...j.skills]
                    .join(" ")
                    .toLowerCase()
                    .includes(t)
            )
    );
    if ($("sort").value === "title") matches.sort((a, b) => a.title.localeCompare(b.title));
    else if ($("sort").value === "newest") matches.sort((a, b) => b.date.localeCompare(a.date));
    else if (tokens.length) {
        const score = (j) => tokens.reduce((sum, t) => sum + (j.title.toLowerCase().includes(t) ? 3 : 1), 0);
        matches.sort((a, b) => score(b) - score(a));
    }
    return matches;
}
function render() {
    const matches = searchJobs();
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(page, pages);
    const filtered =
        !!query || savedOnly || category !== "All listings" || $("location").value || $("employment").value;
    document.body.classList.toggle("results-mode", !!query || savedOnly);
    $("saved").classList.toggle("active", savedOnly);
    $("browse").classList.toggle("active", !savedOnly);
    $("results-heading").hidden = !filtered;
    $("results-title").textContent = savedOnly
        ? "Saved postings"
        : query
          ? `Results for “${query}”`
          : category === "All listings"
            ? "Explore postings"
            : category;
    $("results-total").textContent = `${matches.length} sample posting${matches.length === 1 ? "" : "s"}`;
    document.querySelectorAll(".category").forEach((b, i) => {
        b.classList.toggle("active", categories[i] === category);
        b.setAttribute("aria-pressed", String(categories[i] === category));
    });
    const grid = $("job-grid");
    grid.replaceChildren();
    matches.slice((page - 1) * pageSize, page * pageSize).forEach((j, i) => {
        const style = i % 6 === 1 ? " double" : i % 6 === 2 || i % 6 === 3 ? " filled" : "";
        const card = el("article", "job-card" + style);
        card.dataset.category = j.category;
        card.append(el("div", "eyebrow", j.category.toUpperCase()));
        const title = el("button", "job-title", j.title);
        title.onclick = () => openPosting(j.id);
        card.append(title);
        const meta = el("p", "job-company");
        meta.append(document.createTextNode(j.company), el("span", "", "/"), document.createTextNode(j.location));
        card.append(meta, el("p", "job-snippet", j.snippet));
        const bottom = el("div", "card-bottom");
        bottom.append(el("span", "employment-tag", j.type), saveButton(j.id));
        card.append(bottom);
        grid.append(card);
    });
    if (!matches.length) {
        const empty = el("div", "empty-state");
        empty.append(
            el("h2", "", savedOnly ? "Your own little job section." : "No matching postings."),
            el(
                "p",
                "",
                savedOnly
                    ? "Save a posting using its bookmark to find it here."
                    : "Try another keyword or clear your filters."
            )
        );
        const reset = el("button", "outline-button", savedOnly ? "Browse postings" : "Clear search & filters");
        reset.onclick = resetView;
        empty.append(reset);
        grid.append(empty);
    }
    const pagination = $("pagination");
    pagination.replaceChildren();
    if (matches.length) {
        const previous = el("button", "", "Previous");
        previous.disabled = page === 1;
        previous.onclick = () => goPage(page - 1);
        pagination.append(previous);
        for (let n = 1; n <= pages; n++) {
            const b = el("button", n === page ? "current" : "", String(n));
            b.setAttribute("aria-label", `Page ${n}`);
            if (n === page) b.setAttribute("aria-current", "page");
            b.onclick = () => goPage(n);
            pagination.append(b);
        }
        const next = el("button", "", "Next");
        next.disabled = page === pages;
        next.onclick = () => goPage(page + 1);
        pagination.append(next);
    }
    syncBookmarks();
}
function scrollListings() {
    $("listings").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
    });
}
function goPage(n) {
    page = n;
    render();
    scrollListings();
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
    render();
}
function openPosting(id) {
    const j = jobs.find((j) => j.id === id);
    if (!j) return;
    const content = $("posting-content");
    content.replaceChildren();
    content.append(el("div", "detail-category", j.category.toUpperCase()));
    const head = el("div", "detail-head");
    const title = el("h2", "", j.title);
    title.id = "detail-title";
    head.append(title, saveButton(id));
    content.append(head, el("p", "", `${j.company} / ${j.location}`));
    const meta = el("div", "detail-meta");
    [j.type, ...j.skills].forEach((t) => meta.append(el("span", "", t)));
    content.append(meta, el("h3", "", "About the role"), el("p", "", j.description));
    for (const [heading, items] of [
        ["Responsibilities", j.tasks],
        ["What you’ll bring", j.requirements]
    ]) {
        content.append(el("h3", "", heading));
        const list = el("ul");
        items.forEach((t) => list.append(el("li", "", t)));
        content.append(list);
    }
    const save = el("button", "detail-save", saved.has(id) ? "Saved to your collection" : "Save posting");
    save.id = "detail-save";
    save.dataset.id = id;
    save.onclick = () => toggleSave(id);
    content.append(
        save,
        el(
            "p",
            "detail-note",
            "Illustrative posting for this design preview. These fictional roles are not live vacancies."
        )
    );
    $("posting-dialog").showModal();
    $("posting-dialog").scrollTop = 0;
    document.body.classList.add("modal-open");
}
$("close-dialog").onclick = () => $("posting-dialog").close();
$("posting-dialog").addEventListener("close", () => document.body.classList.remove("modal-open"));
$("posting-dialog").addEventListener("click", (e) => {
    if (e.target === $("posting-dialog")) {
        const r = $("posting-dialog").getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            $("posting-dialog").close();
    }
});
// Browser-side Trie for this sample. Later populate it with the actual lexicon.
class Trie {
    constructor() {
        this.root = { children: {}, end: false };
    }
    insert(word) {
        let node = this.root;
        for (const letter of word) {
            node.children[letter] ??= { children: {}, end: false };
            node = node.children[letter];
        }
        node.end = true;
    }
    suggest(prefix, limit = 5) {
        let node = this.root;
        for (const letter of prefix) {
            node = node.children[letter];
            if (!node) return [];
        }
        const result = [];
        function collect(n, w) {
            if (result.length >= limit) return;
            if (n.end) result.push(w);
            for (const c of Object.keys(n.children).sort()) {
                collect(n.children[c], w + c);
                if (result.length >= limit) break;
            }
        }
        collect(node, prefix);
        return result;
    }
}
const trie = new Trie();
jobs.forEach((j) =>
    [...j.title.toLowerCase().split(/\s+/), ...j.skills.map((s) => s.toLowerCase())].forEach((word) =>
        trie.insert(word)
    )
);
function closeSuggestions() {
    $("suggestions").hidden = true;
    $("query").setAttribute("aria-expanded", "false");
    $("query").removeAttribute("aria-activedescendant");
    suggestionIndex = -1;
}
function chooseSuggestion(word) {
    $("query").value = $("query").value.replace(/\S*$/, word);
    closeSuggestions();
    $("query").focus();
    $("clear").hidden = false;
}
$("query").addEventListener("input", () => {
    $("clear").hidden = !$("query").value;
    const prefix = $("query").value.toLowerCase().match(/\S+$/)?.[0];
    const words = prefix ? trie.suggest(prefix) : [];
    const list = $("suggestions");
    list.replaceChildren();
    suggestionIndex = -1;
    $("query").removeAttribute("aria-activedescendant");
    words.forEach((word, i) => {
        const li = el("li", "", word);
        li.id = `suggestion-${i}`;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.onpointerdown = (e) => e.preventDefault();
        li.onclick = () => chooseSuggestion(word);
        list.append(li);
    });
    list.hidden = !words.length;
    $("query").setAttribute("aria-expanded", String(!!words.length));
});
$("query").addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSuggestions();
    const items = [...$("suggestions").children];
    if ($("suggestions").hidden || !items.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        suggestionIndex = (suggestionIndex + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
        items.forEach((item, i) => {
            item.classList.toggle("selected", i === suggestionIndex);
            item.setAttribute("aria-selected", String(i === suggestionIndex));
        });
        $("query").setAttribute("aria-activedescendant", items[suggestionIndex].id);
    }
    if (e.key === "Enter" && suggestionIndex >= 0) {
        e.preventDefault();
        chooseSuggestion(items[suggestionIndex].textContent);
    }
});
$("query").addEventListener("blur", closeSuggestions);
$("search-form").onsubmit = (e) => {
    e.preventDefault();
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
    resetView();
    savedOnly = true;
    render();
    scrollListings();
};
document.querySelector(".wordmark").onclick = (e) => {
    e.preventDefault();
    resetView();
    window.scrollTo({ top: 0, behavior: "auto" });
};
document.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => openPosting(Number(b.dataset.open))));
$("filter-toggle").onclick = () => {
    const opening = $("filters").hidden;
    $("filters").hidden = !opening;
    $("filter-toggle").setAttribute("aria-expanded", String(opening));
};
["location", "employment", "sort"].forEach(
    (id) =>
        ($(id).onchange = () => {
            page = 1;
            render();
        })
);
$("reset-filters").onclick = () => {
    $("location").value = "";
    $("employment").value = "";
    $("sort").value = "relevance";
    page = 1;
    render();
};
render();

$("edition-date").textContent = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
}).format(new Date());


(() => {
    const dialog = document.getElementById("add-posting-dialog");
    const form = document.getElementById("add-posting-form");
    const category = document.getElementById("notice-category");
    const submit = document.getElementById("publish-notice");
    const error = document.getElementById("notice-error");

    const colors = {
        Engineering: "#62bddb",
        Design: "#e791ad",
        Data: "#e4d265",
        Marketing: "#e9dfef",
        Accounts: "#e7efdf"
    };

    let busy = false;

    function updateCategoryColor() {
        category.style.color = colors[category.value];
    }

    document.getElementById("add-posting-button").onclick = () => {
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

    document.getElementById("close-add-posting").onclick = closeForm;
    document.getElementById("cancel-add-posting").onclick = closeForm;

    category.onchange = updateCategoryColor;

    dialog.addEventListener("cancel", event => {
        if (busy) {
            event.preventDefault();
        }
    });

    dialog.addEventListener("close", () => {
        document.body.classList.remove("modal-open");
    });

    form.onsubmit = async event => {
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

            const contentType = response.headers.get("content-type") || "";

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

            const toast = document.getElementById("toast");

            if (toast) {
                toast.textContent = "Posting added successfully.";
                toast.classList.add("visible");

                setTimeout(() => {
                    toast.classList.remove("visible");
                }, 2500);
            }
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