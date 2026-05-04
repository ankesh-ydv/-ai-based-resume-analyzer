(function () {
  "use strict";

  const STORAGE_KEYS = {
    theme: "resumeAnalyzerTheme",
    history: "resumeAnalyzerHistory"
  };

  const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;

  // Shared mutable state for currently loaded resume and latest analysis output.
  const state = {
    resumeText: "",
    fileName: "",
    lastResult: null
  };

  const stopWords = new Set([
    "a",
    "about",
    "above",
    "after",
    "again",
    "against",
    "all",
    "am",
    "an",
    "and",
    "any",
    "are",
    "as",
    "at",
    "be",
    "because",
    "been",
    "before",
    "being",
    "below",
    "between",
    "both",
    "but",
    "by",
    "can",
    "did",
    "do",
    "does",
    "doing",
    "down",
    "during",
    "each",
    "few",
    "for",
    "from",
    "further",
    "had",
    "has",
    "have",
    "having",
    "he",
    "her",
    "here",
    "hers",
    "herself",
    "him",
    "himself",
    "his",
    "how",
    "i",
    "if",
    "in",
    "into",
    "is",
    "it",
    "its",
    "itself",
    "just",
    "me",
    "more",
    "most",
    "my",
    "myself",
    "no",
    "nor",
    "not",
    "now",
    "of",
    "off",
    "on",
    "once",
    "only",
    "or",
    "other",
    "our",
    "ours",
    "ourselves",
    "out",
    "over",
    "own",
    "same",
    "she",
    "should",
    "so",
    "some",
    "such",
    "than",
    "that",
    "the",
    "their",
    "theirs",
    "them",
    "themselves",
    "then",
    "there",
    "these",
    "they",
    "this",
    "those",
    "through",
    "to",
    "too",
    "under",
    "until",
    "up",
    "very",
    "was",
    "we",
    "were",
    "what",
    "when",
    "where",
    "which",
    "while",
    "who",
    "whom",
    "why",
    "will",
    "with",
    "you",
    "your",
    "yours",
    "yourself",
    "yourselves",
    "candidate",
    "role",
    "job",
    "work",
    "ability",
    "required",
    "preferred",
    "using",
    "must",
    "across",
    "within",
    "based",
    "strong",
    "excellent",
    "good",
    "experience"
  ]);

  const actionVerbs = [
    "achieved",
    "built",
    "created",
    "delivered",
    "designed",
    "drove",
    "enhanced",
    "executed",
    "improved",
    "implemented",
    "increased",
    "launched",
    "led",
    "managed",
    "optimized",
    "reduced",
    "resolved",
    "scaled",
    "streamlined",
    "transformed"
  ];

  const experienceWords = [
    "years",
    "year",
    "experienced",
    "hands-on",
    "senior",
    "lead",
    "managed",
    "ownership",
    "delivered",
    "architected",
    "deployed",
    "production",
    "mentor",
    "collaboration",
    "cross-functional",
    "stakeholder",
    "impact"
  ];

  const skillLexicon = [
    "javascript",
    "typescript",
    "html",
    "css",
    "react",
    "next.js",
    "node.js",
    "express",
    "rest",
    "graphql",
    "redux",
    "tailwind",
    "sass",
    "jest",
    "cypress",
    "playwright",
    "webpack",
    "vite",
    "docker",
    "kubernetes",
    "aws",
    "azure",
    "gcp",
    "sql",
    "mysql",
    "postgresql",
    "mongodb",
    "firebase",
    "python",
    "java",
    "c#",
    "microservices",
    "agile",
    "scrum",
    "ci/cd",
    "git",
    "unit testing",
    "api",
    "seo",
    "performance optimization",
    "accessibility",
    "data structures"
  ];

  const sampleResumeText = [
    "Aarav Sharma",
    "Frontend Engineer | Bengaluru, India",
    "",
    "SUMMARY",
    "Frontend engineer with 5+ years of experience building scalable web applications using JavaScript, TypeScript, React, HTML, CSS, and REST APIs.",
    "",
    "EXPERIENCE",
    "Senior Frontend Developer, NovaTech Labs (2022 - Present)",
    "- Led migration from legacy UI to React + TypeScript, improving release velocity by 35%.",
    "- Implemented performance optimization techniques that reduced page load time by 42%.",
    "- Collaborated with product and backend teams to ship dashboard features used by 120K+ users.",
    "- Built reusable component library and improved accessibility compliance to WCAG 2.1 AA.",
    "",
    "Frontend Developer, PixelSprint (2019 - 2022)",
    "- Developed responsive interfaces with JavaScript, HTML, CSS, and Sass.",
    "- Integrated SQL-backed analytics APIs and increased conversion by 18%.",
    "- Wrote unit tests with Jest and end-to-end tests with Cypress.",
    "",
    "SKILLS",
    "JavaScript, TypeScript, React, HTML, CSS, REST API, SQL, Jest, Cypress, Git, Agile, Performance Optimization, Accessibility"
  ].join("\n");

  const sampleJobDescription = [
    "We are hiring a Frontend Engineer with 3+ years of experience.",
    "Required skills: JavaScript, React, HTML, CSS, REST APIs, SQL, unit testing, performance optimization, and accessibility.",
    "You will collaborate with cross-functional teams, build reusable components, and deliver measurable product impact."
  ].join(" ");

  const elements = {
    body: document.body,
    themeToggle: document.getElementById("themeToggle"),
    dropZone: document.getElementById("dropZone"),
    resumeInput: document.getElementById("resumeInput"),
    pickFileBtn: document.getElementById("pickFileBtn"),
    sampleResumeBtn: document.getElementById("sampleResumeBtn"),
    fileInfo: document.getElementById("fileInfo"),
    jobDescription: document.getElementById("jobDescription"),
    sampleJdBtn: document.getElementById("sampleJdBtn"),
    clearBtn: document.getElementById("clearBtn"),
    analyzeBtn: document.getElementById("analyzeBtn"),
    btnLabel: document.querySelector(".btn-label"),
    btnSpinner: document.querySelector(".btn-spinner"),
    loadingOverlay: document.getElementById("loadingOverlay"),
    loadingText: document.getElementById("loadingText"),
    toast: document.getElementById("toast"),
    resultsSection: document.getElementById("resultsSection"),
    scoreRing: document.getElementById("scoreRing"),
    atsScoreValue: document.getElementById("atsScoreValue"),
    matchPercentage: document.getElementById("matchPercentage"),
    matchBarFill: document.getElementById("matchBarFill"),
    strengthAreas: document.getElementById("strengthAreas"),
    matchedSkills: document.getElementById("matchedSkills"),
    missingSkills: document.getElementById("missingSkills"),
    missingKeywords: document.getElementById("missingKeywords"),
    suggestions: document.getElementById("suggestions"),
    resumePreview: document.getElementById("resumePreview"),
    historyList: document.getElementById("historyList"),
    downloadReportBtn: document.getElementById("downloadReportBtn")
  };

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";
  }

  init();

  function init() {
    applySavedTheme();
    bindEvents();
    renderHistory();
  }

  function bindEvents() {
    elements.themeToggle.addEventListener("click", toggleTheme);
    elements.pickFileBtn.addEventListener("click", () => elements.resumeInput.click());
    elements.dropZone.addEventListener("click", () => elements.resumeInput.click());
    elements.dropZone.addEventListener("keydown", handleDropZoneKeydown);
    elements.dropZone.addEventListener("dragover", handleDragOver);
    elements.dropZone.addEventListener("dragleave", handleDragLeave);
    elements.dropZone.addEventListener("drop", handleDrop);
    elements.resumeInput.addEventListener("change", handleFileInputChange);
    elements.sampleResumeBtn.addEventListener("click", useSampleResume);
    elements.sampleJdBtn.addEventListener("click", () => {
      elements.jobDescription.value = sampleJobDescription;
      showToast("Sample job description loaded.");
    });
    elements.clearBtn.addEventListener("click", clearInputs);
    elements.analyzeBtn.addEventListener("click", runAnalysis);
    elements.downloadReportBtn.addEventListener("click", downloadReportPdf);
  }

  function applySavedTheme() {
    const theme = localStorage.getItem(STORAGE_KEYS.theme);
    if (theme === "dark") {
      elements.body.classList.add("dark");
    }
  }

  function toggleTheme() {
    elements.body.classList.toggle("dark");
    const nextTheme = elements.body.classList.contains("dark") ? "dark" : "light";
    localStorage.setItem(STORAGE_KEYS.theme, nextTheme);
  }

  function handleDropZoneKeydown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      elements.resumeInput.click();
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    elements.dropZone.classList.add("drag-over");
  }

  function handleDragLeave() {
    elements.dropZone.classList.remove("drag-over");
  }

  function handleDrop(event) {
    event.preventDefault();
    elements.dropZone.classList.remove("drag-over");
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      processResumeFile(file);
    }
  }

  function handleFileInputChange(event) {
    const file = event.target.files?.[0];
    if (file) {
      processResumeFile(file);
      elements.resumeInput.value = "";
    }
  }

  async function processResumeFile(file) {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      showToast("Invalid file type. Please upload a PDF file.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      showToast("File is too large. Please upload a PDF smaller than 8MB.");
      return;
    }

    if (!window.pdfjsLib) {
      showToast("PDF parser failed to load. Check internet connection and try again.");
      return;
    }

    try {
      setLoading(true, "Extracting text from PDF...");
      const extractedText = await extractTextFromPdf(file);
      const normalized = extractedText.trim();

      if (!normalized) {
        showToast("No extractable text found in this PDF.");
        return;
      }

      state.resumeText = normalized;
      state.fileName = file.name;
      elements.fileInfo.textContent = `Uploaded: ${file.name}`;
      renderResumePreview(state.resumeText, []);
      showToast("Resume processed successfully.");
    } catch (error) {
      console.error(error);
      showToast("Unable to read PDF. Please try another file.");
    } finally {
      setLoading(false);
    }
  }

  async function extractTextFromPdf(file) {
    const buffer = await file.arrayBuffer();
    const pdfDocument = await window.pdfjsLib.getDocument({ data: buffer }).promise;
    let allText = "";

    for (let page = 1; page <= pdfDocument.numPages; page += 1) {
      const pageData = await pdfDocument.getPage(page);
      const textContent = await pageData.getTextContent();
      const pageText = textContent.items.map((item) => item.str).join(" ");
      allText += `${pageText}\n`;
    }

    return allText;
  }

  function useSampleResume() {
    state.resumeText = sampleResumeText;
    state.fileName = "sample_resume.pdf";
    elements.fileInfo.textContent = "Loaded sample resume";
    renderResumePreview(state.resumeText, []);
    showToast("Sample resume loaded.");
  }

  function clearInputs() {
    state.resumeText = "";
    state.fileName = "";
    state.lastResult = null;
    elements.fileInfo.textContent = "No resume uploaded";
    elements.resumePreview.textContent = "Resume text will appear here.";
    elements.jobDescription.value = "";
    elements.resultsSection.classList.add("hidden");
    showToast("Inputs cleared.");
  }

  async function runAnalysis() {
    const jobDescription = elements.jobDescription.value.trim();
    const resumeText = state.resumeText.trim();

    if (!resumeText) {
      showToast("Resume text is empty. Upload a PDF or use sample resume.");
      return;
    }

    if (!jobDescription) {
      showToast("Job description is empty. Please paste a description.");
      return;
    }

    try {
      toggleAnalyzeButton(true);
      setLoading(true, "Analyzing resume...");
      const result = analyzeResume(resumeText, jobDescription);
      state.lastResult = result;
      renderResults(result);
      renderResumePreview(resumeText, result.matchedKeywords);
      saveAnalysisHistory(result);
      renderHistory();
      elements.resultsSection.classList.remove("hidden");
      showToast("Analysis completed.");
    } catch (error) {
      console.error(error);
      showToast("Analysis failed. Please try again.");
    } finally {
      toggleAnalyzeButton(false);
      setLoading(false);
    }
  }

  function analyzeResume(resumeText, jobDescription) {
    // 1) Normalize and tokenize both resume + JD for ATS-style keyword matching.
    const resumeTokens = tokenizeAndNormalize(resumeText);
    const jdTokens = tokenizeAndNormalize(jobDescription);

    if (!resumeTokens.length) {
      throw new Error("Resume tokenization produced empty content.");
    }
    if (!jdTokens.length) {
      throw new Error("Job description tokenization produced empty content.");
    }

    // 2) Pull highest-signal keywords from the JD and check resume coverage.
    const keywordData = extractTopKeywords(jdTokens, 40);
    const jdKeywords = keywordData.map((item) => item.word);
    const resumeTokenSet = new Set(resumeTokens);

    const matchedKeywords = jdKeywords.filter((word) => resumeTokenSet.has(word));
    const missingKeywords = jdKeywords.filter((word) => !resumeTokenSet.has(word));

    const keywordMatchPercent = safePercent(matchedKeywords.length, jdKeywords.length);

    // 3) Match explicit technical/business skills from a normalized lexicon.
    const jdSkills = extractSkills(jobDescription);
    const resumeSkills = extractSkills(resumeText);
    const matchedSkills = jdSkills.filter((skill) => resumeSkills.includes(skill));
    const missingSkills = jdSkills.filter((skill) => !resumeSkills.includes(skill));

    const skillPresence = jdSkills.length
      ? safePercent(matchedSkills.length, jdSkills.length)
      : Math.max(35, Math.round(keywordMatchPercent * 0.72));

    // 4) Blend keyword, skill, and experience signals into final ATS score.
    const experienceScore = calculateExperienceScore(resumeText, jobDescription);
    const atsScore = clamp(
      Math.round(keywordMatchPercent * 0.55 + skillPresence * 0.3 + experienceScore * 0.15),
      0,
      100
    );

    const suggestions = generateSuggestions({
      keywordMatchPercent,
      matchedSkills,
      missingSkills,
      experienceScore,
      resumeText,
      missingKeywords
    });

    return {
      fileName: state.fileName || "resume.pdf",
      atsScore,
      matchPercentage: Math.round(keywordMatchPercent),
      matchedKeywords: matchedKeywords.slice(0, 60),
      missingKeywords: missingKeywords.slice(0, 25),
      matchedSkills,
      missingSkills,
      suggestions,
      strengthAreas: buildStrengthAreas({
        keywordMatchPercent,
        matchedSkills,
        experienceScore,
        resumeText
      }),
      timestamp: new Date().toISOString()
    };
  }

  function tokenizeAndNormalize(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9+\-./#\s]/g, " ")
      .split(/\s+/)
      .map((token) => token.trim())
      .filter((token) => token.length > 2 && !stopWords.has(token));
  }

  function extractTopKeywords(tokens, limit) {
    const freq = Object.create(null);
    for (const token of tokens) {
      freq[token] = (freq[token] || 0) + 1;
    }
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word, count]) => ({ word, count }));
  }

  function extractSkills(text) {
    const lowered = text.toLowerCase();
    return skillLexicon.filter((skill) => {
      const escaped = escapeRegex(skill.toLowerCase());
      const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
      return pattern.test(lowered);
    });
  }

  function calculateExperienceScore(resumeText, jobDescription) {
    const resumeLower = resumeText.toLowerCase();
    const jdLower = jobDescription.toLowerCase();

    const resumeExperienceHits = countWordHits(resumeLower, experienceWords);
    const jdExperienceNeeds = countWordHits(jdLower, experienceWords);
    const yearsInResume = extractYearsValue(resumeLower);
    const yearsInJd = extractYearsValue(jdLower);
    const metricsPresent = /\b\d+(\.\d+)?%?\b|\b\d+[kKmM]\+?\b|\$\d+/.test(resumeLower);

    let score = 0;

    if (jdExperienceNeeds > 0) {
      score += safePercent(resumeExperienceHits, jdExperienceNeeds) * 0.7;
    } else {
      score += Math.min(100, resumeExperienceHits * 12) * 0.45;
    }

    if (yearsInJd > 0 && yearsInResume > 0) {
      score += Math.min(100, safePercent(yearsInResume, yearsInJd)) * 0.2;
    } else if (yearsInResume > 0) {
      score += Math.min(30, yearsInResume * 3);
    }

    if (metricsPresent) {
      score += 15;
    }

    return clamp(Math.round(score), 0, 100);
  }

  function generateSuggestions(context) {
    const suggestions = [];
    const actionVerbCount = countWordHits(context.resumeText.toLowerCase(), actionVerbs);
    const hasMetrics = /\b\d+(\.\d+)?%?\b|\b\d+[kKmM]\+?\b|\$\d+/.test(context.resumeText);

    if (context.keywordMatchPercent < 60) {
      suggestions.push("Tailor your summary and experience bullets with more job-description keywords.");
    }

    if (context.missingSkills.length) {
      suggestions.push(`Include missing skills like ${context.missingSkills.slice(0, 5).join(", ")}.`);
    }

    if (actionVerbCount < 6) {
      suggestions.push("Add more action verbs (achieved, optimized, led, delivered) in bullet points.");
    }

    if (!hasMetrics) {
      suggestions.push("Improve measurable achievements by adding metrics, percentages, or impact numbers.");
    }

    if (context.experienceScore < 55) {
      suggestions.push("Highlight project ownership, production impact, and years of experience more clearly.");
    }

    if (context.missingKeywords.length > 8) {
      suggestions.push("Add a dedicated 'Core Skills' section to improve ATS keyword coverage.");
    }

    return suggestions.length ? suggestions : ["Strong alignment overall. Keep tailoring for each application."];
  }

  function buildStrengthAreas(context) {
    const strengths = [];
    const actionVerbCount = countWordHits(context.resumeText.toLowerCase(), actionVerbs);
    const hasMetrics = /\b\d+(\.\d+)?%?\b|\b\d+[kKmM]\+?\b|\$\d+/.test(context.resumeText);

    if (context.keywordMatchPercent >= 70) {
      strengths.push("High keyword alignment with the target role.");
    }
    if (context.matchedSkills.length >= 4) {
      strengths.push("Strong technical skill overlap.");
    }
    if (context.experienceScore >= 65) {
      strengths.push("Experience signals are relevant and credible.");
    }
    if (actionVerbCount >= 7) {
      strengths.push("Effective action-oriented language.");
    }
    if (hasMetrics) {
      strengths.push("Includes measurable, quantified achievements.");
    }

    return strengths.length ? strengths : ["Good base profile; add targeted keywords for stronger ATS fit."];
  }

  function renderResults(result) {
    animateScore(result.atsScore);
    elements.matchPercentage.textContent = `${result.matchPercentage}%`;
    elements.matchBarFill.style.width = `${result.matchPercentage}%`;

    renderList(elements.strengthAreas, result.strengthAreas, { empty: "No strength areas identified yet." });
    renderList(elements.matchedSkills, result.matchedSkills, { empty: "No explicit skill matches detected." });
    renderList(elements.missingSkills, result.missingSkills, { empty: "No major missing skills detected." });
    renderList(elements.missingKeywords, result.missingKeywords, { empty: "No keyword gaps detected." });
    renderList(elements.suggestions, result.suggestions, { empty: "No suggestions available." });
  }

  function animateScore(targetScore) {
    const current = Number(elements.atsScoreValue.textContent) || 0;
    const start = performance.now();
    const duration = 900;
    const colorClass = getScoreClass(targetScore);

    elements.scoreRing.classList.remove("good", "moderate", "poor");
    elements.scoreRing.classList.add(colorClass);

    function step(timestamp) {
      const progress = Math.min(1, (timestamp - start) / duration);
      const value = Math.round(current + (targetScore - current) * progress);
      const degrees = (value / 100) * 360;

      elements.atsScoreValue.textContent = String(value);
      elements.scoreRing.style.background = `conic-gradient(${getScoreColor(value)} ${degrees}deg, var(--ring-track) 0deg)`;

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }

    window.requestAnimationFrame(step);
  }

  function renderResumePreview(resumeText, matchedKeywords) {
    if (!resumeText.trim()) {
      elements.resumePreview.textContent = "Resume text will appear here.";
      return;
    }
    const highlighted = highlightKeywords(resumeText, matchedKeywords);
    elements.resumePreview.innerHTML = highlighted;
  }

  function highlightKeywords(text, keywords) {
    if (!keywords.length) {
      return escapeHtml(text).replace(/\n/g, "<br>");
    }

    const dedupedKeywords = Array.from(new Set(keywords.map((word) => word.toLowerCase()))).filter(Boolean);
    if (!dedupedKeywords.length) {
      return escapeHtml(text).replace(/\n/g, "<br>");
    }

    const pattern = dedupedKeywords
      .map((word) => escapeRegex(word))
      .sort((a, b) => b.length - a.length)
      .join("|");

    const regex = new RegExp(`\\b(${pattern})\\b`, "gi");
    let lastIndex = 0;
    let output = "";

    // Render highlighted output safely by escaping non-matched segments first.
    text.replace(regex, (match, _group, offset) => {
      output += escapeHtml(text.slice(lastIndex, offset));
      output += `<span class="keyword-match">${escapeHtml(match)}</span>`;
      lastIndex = offset + match.length;
      return match;
    });

    output += escapeHtml(text.slice(lastIndex));
    return output.replace(/\n/g, "<br>");
  }

  function renderList(container, items, options) {
    container.innerHTML = "";
    if (!items || !items.length) {
      const li = document.createElement("li");
      li.textContent = options.empty;
      container.appendChild(li);
      return;
    }
    for (const item of items) {
      const li = document.createElement("li");
      li.textContent = item;
      container.appendChild(li);
    }
  }

  function saveAnalysisHistory(result) {
    const history = getHistory();
    history.unshift({
      id: `${Date.now()}`,
      timestamp: result.timestamp,
      fileName: result.fileName,
      score: result.atsScore,
      match: result.matchPercentage,
      missingSkills: result.missingSkills.slice(0, 6),
      matchedSkills: result.matchedSkills.slice(0, 6)
    });

    const trimmed = history.slice(0, 8);
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(trimmed));
  }

  function renderHistory() {
    const history = getHistory();
    elements.historyList.innerHTML = "";

    if (!history.length) {
      elements.historyList.innerHTML = "<p class='muted'>No previous analyses yet.</p>";
      return;
    }

    for (const item of history) {
      const card = document.createElement("article");
      card.className = "history-item";
      card.innerHTML = [
        `<h4>${escapeHtml(item.fileName || "Resume")}</h4>`,
        `<p><strong>Score:</strong> ${Number(item.score) || 0}</p>`,
        `<p><strong>Match:</strong> ${Number(item.match) || 0}%</p>`,
        `<p><strong>Missing:</strong> ${escapeHtml((item.missingSkills || []).join(", ") || "None")}</p>`,
        `<p><strong>Date:</strong> ${new Date(item.timestamp).toLocaleString()}</p>`
      ].join("");
      elements.historyList.appendChild(card);
    }
  }

  function downloadReportPdf() {
    if (!state.lastResult) {
      showToast("Run analysis before downloading report.");
      return;
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
      showToast("PDF report library failed to load.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const result = state.lastResult;
    const margin = 14;
    let y = 16;

    const addLine = (text, size, bold) => {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(size);
      const lines = doc.splitTextToSize(text, 180);
      doc.text(lines, margin, y);
      y += lines.length * (size * 0.5 + 1.8);
      if (y > 275) {
        doc.addPage();
        y = 16;
      }
    };

    addLine("AI-Based Resume Analyzer Report", 16, true);
    addLine(`File: ${result.fileName}`, 11, false);
    addLine(`Generated: ${new Date(result.timestamp).toLocaleString()}`, 10, false);
    addLine(`ATS Score: ${result.atsScore}/100`, 12, true);
    addLine(`Match Percentage: ${result.matchPercentage}%`, 11, false);

    addLine("Strength Areas", 12, true);
    result.strengthAreas.forEach((item) => addLine(`- ${item}`, 10, false));

    addLine("Matched Skills", 12, true);
    addLine(result.matchedSkills.join(", ") || "None", 10, false);

    addLine("Missing Skills", 12, true);
    addLine(result.missingSkills.join(", ") || "None", 10, false);

    addLine("Suggestions", 12, true);
    result.suggestions.forEach((item) => addLine(`- ${item}`, 10, false));

    addLine("Missing Keywords", 12, true);
    addLine(result.missingKeywords.join(", ") || "None", 10, false);

    doc.save("resume-analysis-report.pdf");
  }

  function countWordHits(text, words) {
    let total = 0;
    for (const word of words) {
      const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, "gi");
      const matches = text.match(regex);
      total += matches ? matches.length : 0;
    }
    return total;
  }

  function extractYearsValue(text) {
    const matches = text.match(/(\d+)\+?\s*(?:years|year|yrs|yr)/gi) || [];
    if (!matches.length) {
      return 0;
    }
    const values = matches
      .map((entry) => {
        const value = parseInt(entry, 10);
        return Number.isFinite(value) ? value : 0;
      })
      .filter((value) => value > 0);
    return values.length ? Math.max(...values) : 0;
  }

  function safePercent(value, total) {
    if (!total) {
      return 0;
    }
    return (value / total) * 100;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function getScoreClass(score) {
    if (score >= 75) {
      return "good";
    }
    if (score >= 50) {
      return "moderate";
    }
    return "poor";
  }

  function getScoreColor(score) {
    if (score >= 75) {
      return "var(--good)";
    }
    if (score >= 50) {
      return "var(--warn)";
    }
    return "var(--bad)";
  }

  function getHistory() {
    try {
      const historyRaw = localStorage.getItem(STORAGE_KEYS.history);
      if (!historyRaw) {
        return [];
      }
      const parsed = JSON.parse(historyRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_error) {
      return [];
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function toggleAnalyzeButton(isLoading) {
    elements.analyzeBtn.disabled = isLoading;
    elements.btnSpinner.classList.toggle("hidden", !isLoading);
    elements.btnLabel.textContent = isLoading ? "Analyzing..." : "Analyze Resume";
  }

  function setLoading(isVisible, text) {
    elements.loadingOverlay.classList.toggle("hidden", !isVisible);
    elements.loadingText.textContent = text || "Processing...";
  }

  let toastTimer = null;
  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      elements.toast.classList.add("hidden");
    }, 3200);
  }
})();
