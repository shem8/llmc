//! `@folder/name` mentions in a specification body. Each one imports the
//! module it names: `Show each task with @components/task-card.`

use super::metadata::kind_of;

/// Module IDs mentioned in `body`, in order of first appearance. A mention is
/// `@app` or `@<folder>/<name>` for one of the spec folders; anything else
/// after `@` (`@media`, `@testing-library/react`) is ordinary text, and so is
/// everything inside code spans and fenced code blocks.
pub(crate) fn mentions(body: &str) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    let mut fenced = false;
    for line in body.lines() {
        let t = line.trim_start();
        if t.starts_with("```") || t.starts_with("~~~") {
            fenced = !fenced;
            continue;
        }
        if fenced {
            continue;
        }
        let chars: Vec<char> = line.chars().collect();
        let mut code = false;
        let mut i = 0;
        while i < chars.len() {
            let c = chars[i];
            if c == '`' {
                code = !code;
            } else if c == '@' && !code && (i == 0 || !is_word(chars[i - 1])) {
                let mut j = i + 1;
                while j < chars.len()
                    && (chars[j].is_ascii_lowercase() || chars[j].is_ascii_digit() || matches!(chars[j], '-' | '/'))
                {
                    j += 1;
                }
                let id: String = chars[i + 1..j].iter().collect::<String>().trim_end_matches(['-', '/']).to_string();
                let next_is_word = chars.get(i + 1 + id.chars().count()).is_some_and(|&n| is_word(n) && n != '.');
                let named = id == "app" || (id.contains('/') && kind_of(&id).is_some());
                if named && !next_is_word && !found.contains(&id) {
                    found.push(id.clone());
                }
                i = j;
                continue;
            }
            i += 1;
        }
    }
    found
}

/// Names the body declares as exports, in order: a line, or a bullet that is not
/// nested, that starts with a name in code font, such as `` `placePattern` takes a
/// name `` or `` - `card`: the card itself ``. A name is a TypeScript identifier or a
/// CSS custom property.
pub(crate) fn declared(body: &str) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    let mut fenced = false;
    for line in body.lines() {
        let t = line.trim_start();
        if t.starts_with("```") || t.starts_with("~~~") {
            fenced = !fenced;
            continue;
        }
        if fenced || line.len() - t.len() > 1 {
            continue;
        }
        let t = t.strip_prefix("- ").or_else(|| t.strip_prefix("* ")).or_else(|| t.strip_prefix("+ ")).unwrap_or(t);
        let Some(rest) = t.strip_prefix('`') else { continue };
        let Some((name, _)) = rest.split_once('`') else { continue };
        if is_name(name) && !found.iter().any(|f| f == name) {
            found.push(name.to_string());
        }
    }
    found
}

fn is_name(s: &str) -> bool {
    let identifier = |s: &str| {
        s.chars().next().is_some_and(|c| c.is_ascii_alphabetic() || matches!(c, '_' | '$'))
            && s.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '$'))
    };
    let property =
        |s: &str| s.strip_prefix("--").is_some_and(|p| !p.is_empty() && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '-'));
    identifier(s) || property(s)
}

fn is_word(c: char) -> bool {
    c.is_alphanumeric() || matches!(c, '_' | '-' | '.' | '@' | '/')
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lines_that_start_with_a_name_in_code_font_declare_it() {
        let body = "`placePattern` takes a name.\n- `card`: the card.\n- `--color-text`: dark navy.\n  - `nested` is not one.\nThe `middle` is not one.\n`two words` is not one.\n```\n`fenced`\n```\n`card` again.";
        assert_eq!(declared(body), ["placePattern", "card", "--color-text"]);
    }

    #[test]
    fn finds_mentions_of_spec_folders() {
        let body = "Show each task with @components/task-card, styled with @styles/task-list.\n\
                    Again @components/task-card. Wrapped in @app.";
        assert_eq!(mentions(body), ["components/task-card", "styles/task-list", "app"]);
    }

    #[test]
    fn ignores_other_at_signs_and_code() {
        let body = "Uses @media queries, @testing-library/react, mail@models/x and `@models/task`.\n\
                    ```\n@models/task\n```\n@apple @models/ @unknown/thing";
        assert!(mentions(body).is_empty(), "{:?}", mentions(body));
    }
}
