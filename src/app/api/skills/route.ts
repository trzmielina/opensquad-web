import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import YAML from "yaml";

// Cache in memory to make it blazingly fast
let cachedSkills: any[] | null = null;
let cacheTime: number = 0;
const CACHE_DURATION = 1000 * 60 * 10; // 10 minutes cache

export async function GET() {
  try {
    const now = Date.now();
    if (cachedSkills && (now - cacheTime < CACHE_DURATION)) {
      return NextResponse.json(cachedSkills);
    }

    const skillsDir = path.resolve(process.cwd(), "../skills");

    if (!fs.existsSync(skillsDir)) {
      return NextResponse.json(
        { error: "Skills directory not found" },
        { status: 404 }
      );
    }

    // Read skills directory
    const entries = await fs.promises.readdir(skillsDir, { withFileTypes: true });
    const skillFolders = entries.filter(e => e.isDirectory() && !e.name.startsWith("."));

    // Parse categories from main README.md
    const categoryMap: Record<string, string> = {};
    const readmePath = path.join(skillsDir, "README.md");
    if (fs.existsSync(readmePath)) {
      try {
        const readmeContent = await fs.promises.readFile(readmePath, "utf8");
        let currentCategory = "Outros";
        const lines = readmeContent.split(/\r?\n/);
        for (const line of lines) {
          const headerMatch = line.match(/^###\s+(.+)$/);
          if (headerMatch) {
            currentCategory = headerMatch[1].trim();
            continue;
          }
          const skillMatch = line.match(/-\s+`@([^`]+)`/);
          if (skillMatch) {
            const skillId = skillMatch[1].trim();
            categoryMap[skillId] = currentCategory;
          }
        }
      } catch (e) {
        console.error("Error parsing README.md for categories:", e);
      }
    }

    const skills = await Promise.all(
      skillFolders.map(async (folder) => {
        const folderName = folder.name;
        const skillMdPath = path.join(skillsDir, folderName, "SKILL.md");

        if (!fs.existsSync(skillMdPath)) {
          return null;
        }

        try {
          const fileContent = await fs.promises.readFile(skillMdPath, "utf8");
          
          // Regex to match YAML frontmatter between --- and ---
          const frontmatterRegex = /^---\r?\n([\s\S]+?)\r?\n---/;
          const match = fileContent.match(frontmatterRegex);

          let metadata: any = {};
          let content = fileContent;

          if (match) {
            try {
              metadata = YAML.parse(match[1]);
              content = fileContent.slice(match[0].length).trim();
            } catch (e) {
              console.error(`Error parsing YAML frontmatter for ${folderName}:`, e);
            }
          }

          const id = folderName;
          const name = metadata.name || folderName.replace(/-/g, " ");
          const description = metadata.description || "Sem descrição disponível.";

          // Resolve category from README map
          let category = categoryMap[id] || "Outros";

          // Heuristic fallbacks if category is "Outros"
          if (category === "Outros") {
            const lowerName = id.toLowerCase();
            if (/design|art|visual|logo|creative|animation|image|color|css|icon|canvas|tailwind|swiftui|apple|avatar|perception|brand/i.test(lowerName)) {
              category = "Creative & Design";
            } else if (/code|dev|debug|test|git|api|refactor|lint|build|compiler|npm|rust|go|py|java|c-|clerk|auth|server|docker|k8s|solidity|db|database|query|sql|cyber|security|hack|exploit|audit/i.test(lowerName)) {
              category = "Development & Engineering";
            } else if (/doc|pdf|excel|word|ppt|sheet|xlsx|docx|slide|comms|report|write|article|copy|seo|email|newsletter|blog|mkt|post|social|instagram|linkedin|tiktok|twitter|youtube/i.test(lowerName)) {
              category = "Documentation & Office";
            } else if (/plan|workflow|scaffold|track|session|tmux|agent-manager|mise|schedule/i.test(lowerName)) {
              category = "Planning & Workflow";
            } else if (/mcp|skill|dispatch|parallel|extension/i.test(lowerName)) {
              category = "System Extension";
            }
          }

          return {
            id,
            name,
            description,
            category,
            fullContent: content,
            prompt: content
          };
        } catch (err) {
          console.error(`Error processing skill folder ${folderName}:`, err);
          return null;
        }
      })
    );

    // Filter nulls and sort skills alphabetically
    const filteredSkills = (skills.filter(Boolean) as any[]).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    cachedSkills = filteredSkills;
    cacheTime = now;

    return NextResponse.json(filteredSkills);
  } catch (error: any) {
    console.error("Error loading skills:", error);
    return NextResponse.json(
      { error: error.message || "Failed to load skills" },
      { status: 500 }
    );
  }
}
