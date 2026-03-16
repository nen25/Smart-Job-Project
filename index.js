const express = require("express");
const cors = require("cors");
const { graphql, buildSchema } = require("graphql");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const skillsCatalog = [
  "Python",
  "SQL",
  "Machine Learning",
  "Pandas",
  "Statistics",
  "React",
  "Node.js",
  "TypeScript",
  "AWS",
  "Docker",
  "Java",
  "C++",
  "Data Structures",
  "Communication",
  "Problem Solving",
  "System Design",
];

const roleTemplates = [
  { title: "Data Science Intern", requiredSkills: ["Python", "Machine Learning", "Pandas", "Statistics", "SQL"] },
  { title: "Backend Developer", requiredSkills: ["Node.js", "SQL", "Docker", "AWS", "System Design"] },
  { title: "Frontend Engineer", requiredSkills: ["React", "TypeScript", "Communication", "Problem Solving"] },
  { title: "AI Engineer Intern", requiredSkills: ["Python", "Machine Learning", "Statistics", "Docker"] },
  { title: "Cloud Engineer", requiredSkills: ["AWS", "Docker", "Node.js", "System Design"] },
  { title: "Full Stack Developer", requiredSkills: ["React", "Node.js", "SQL", "TypeScript"] },
  { title: "Data Analyst", requiredSkills: ["Python", "SQL", "Pandas", "Statistics"] },
  { title: "Software Engineer", requiredSkills: ["Data Structures", "Problem Solving", "Java", "Communication"] },
];

const companies = ["Insight Labs", "CloudNexus", "PixelForge", "NeuroStack", "DataSphere", "CodeHive", "AeroByte", "QuantumSoft"];
const locations = ["Remote", "Bengaluru", "Hyderabad", "Pune", "Chennai", "Noida", "Delhi", "Mumbai"];

function generateJobDatabase(totalJobs = 1000) {
  return Array.from({ length: totalJobs }, (_, index) => {
    const role = roleTemplates[index % roleTemplates.length];
    const company = companies[index % companies.length];
    const location = locations[index % locations.length];
    const type = index % 3 === 0 ? "Internship" : "Full-Time";

    return {
      id: `job-${index + 1}`,
      title: role.title,
      company,
      location,
      type,
      requiredSkills: role.requiredSkills,
    };
  });
}

const jobDatabase = generateJobDatabase(1000);

function normalizeSkills(rawSkills = []) {
  return rawSkills
    .map((skill) => String(skill || "").trim())
    .filter(Boolean)
    .map((skill) => {
      const exact = skillsCatalog.find((k) => k.toLowerCase() === skill.toLowerCase());
      return exact || skill;
    });
}

function extractSkillsFromText(text = "") {
  const lowered = text.toLowerCase();
  return skillsCatalog.filter((skill) => lowered.includes(skill.toLowerCase()));
}

function resumeScore(resumeText) {
  const text = (resumeText || "").trim();
  const extracted = extractSkillsFromText(text);
  const base = Math.min(50, Math.floor(text.length / 20));
  const skillBonus = Math.min(30, extracted.length * 5);
  const keywordBonus = ["projects", "experience", "education", "certification"].reduce(
    (acc, keyword) => acc + (text.toLowerCase().includes(keyword) ? 5 : 0),
    0
  );
  const score = Math.min(100, base + skillBonus + keywordBonus);

  const commonATSSkills = ["Python", "SQL", "Machine Learning", "React", "Node.js", "Docker"];
  const missingSkills = commonATSSkills.filter((skill) => !extracted.includes(skill));

  const suggestions = [];
  if (text.length < 600) suggestions.push("Increase resume detail with measurable achievements.");
  if (!text.toLowerCase().includes("project")) suggestions.push("Add a dedicated projects section.");
  if (!text.toLowerCase().includes("experience")) suggestions.push("Add internships or practical experience highlights.");
  if (missingSkills.length > 0) suggestions.push("Include relevant job keywords naturally to improve ATS matching.");

  return {
    score,
    extractedSkills: extracted,
    missingSkills,
    suggestions,
  };
}

function skillGap(userSkills = [], requiredSkills = []) {
  const normalizedUser = normalizeSkills(userSkills);
  const normalizedRequired = normalizeSkills(requiredSkills);

  const missing = normalizedRequired.filter(
    (required) => !normalizedUser.some((s) => s.toLowerCase() === required.toLowerCase())
  );

  const matched = normalizedRequired.length - missing.length;
  const matchPercent = normalizedRequired.length
    ? Math.round((matched / normalizedRequired.length) * 100)
    : 0;

  return { missingSkills: missing, matchPercent };
}

function recommendJobs(userSkills = []) {
  const normalizedUser = normalizeSkills(userSkills);

  const scored = jobDatabase.map((job) => {
    const gap = skillGap(normalizedUser, job.requiredSkills);
    return {
      ...job,
      matchScore: gap.matchPercent,
      missingSkills: gap.missingSkills,
    };
  });

  return scored.sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);
}

const schema = buildSchema(`
  type ResumeAnalysis {
    score: Int!
    extractedSkills: [String!]!
    missingSkills: [String!]!
    suggestions: [String!]!
  }

  type SkillGapResult {
    missingSkills: [String!]!
    matchPercent: Int!
  }

  type JobRecommendation {
    id: ID!
    title: String!
    company: String!
    location: String!
    type: String!
    requiredSkills: [String!]!
    matchScore: Int!
    missingSkills: [String!]!
  }

  type Query {
    health: String!
    jobs(limit: Int = 20, offset: Int = 0): [JobRecommendation!]!
    totalJobs: Int!
    interviewQuestions(role: String!): [String!]!
  }

  type Mutation {
    analyzeResume(resumeText: String!): ResumeAnalysis!
    analyzeSkillGap(userSkills: [String!]!, requiredSkills: [String!]!): SkillGapResult!
    recommendJobs(userSkills: [String!]!): [JobRecommendation!]!
    generateCoverLetter(name: String!, role: String!, company: String!): String!
  }
`);

const rootValue = {
  health: () => "AI Career Navigator API is running",
  jobs: ({ limit = 20, offset = 0 }) => {
    const safeOffset = Math.max(0, offset);
    const safeLimit = Math.max(1, Math.min(100, limit));
    return jobDatabase
      .slice(safeOffset, safeOffset + safeLimit)
      .map((job) => ({ ...job, matchScore: 0, missingSkills: [] }));
  },
  totalJobs: () => jobDatabase.length,
  interviewQuestions: ({ role }) => {
    const lowerRole = role.toLowerCase();
    if (lowerRole.includes("data")) {
      return [
        "Explain bias-variance tradeoff with a practical example.",
        "How do you handle missing values in a real dataset?",
        "Describe a machine learning project where your model failed and what you changed.",
        "How would you evaluate a classification model beyond accuracy?",
      ];
    }
    if (lowerRole.includes("backend")) {
      return [
        "Design a scalable API for job recommendations.",
        "How do you optimize a slow SQL query?",
        "Explain caching strategy with Redis for high traffic endpoints.",
        "When would you choose GraphQL over REST for a product like this?",
      ];
    }
    return [
      "Tell me about a project where you solved a difficult problem.",
      "How do you prioritize tasks when deadlines overlap?",
      "Describe your approach to learning a new technology quickly.",
      "How do you handle constructive feedback in a team?",
    ];
  },
  analyzeResume: ({ resumeText }) => resumeScore(resumeText),
  analyzeSkillGap: ({ userSkills, requiredSkills }) => skillGap(userSkills, requiredSkills),
  recommendJobs: ({ userSkills }) => recommendJobs(userSkills),
  generateCoverLetter: ({ name, role, company }) => {
    return `Dear Hiring Manager at ${company},\n\nI am ${name}, and I am excited to apply for the ${role} role. My background in software development, problem solving, and hands-on projects aligns well with your team’s goals.\n\nI bring practical experience in building scalable applications, collaborating effectively, and learning quickly in fast-paced environments. I am particularly motivated by opportunities where I can contribute impactfully while continuing to grow my technical depth.\n\nThank you for considering my application. I would welcome the chance to discuss how I can add value to ${company}.\n\nSincerely,\n${name}`;
  },
};

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/graphql", async (req, res) => {
  const { query, variables, operationName } = req.body;

  if (!query) {
    return res.status(400).json({ errors: [{ message: "GraphQL query is required" }] });
  }

  const result = await graphql({
    schema,
    source: query,
    rootValue,
    variableValues: variables,
    operationName,
  });

  if (result.errors) {
    return res.status(400).json(result);
  }

  return res.json(result);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
