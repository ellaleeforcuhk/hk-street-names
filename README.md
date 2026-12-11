# Hong Kong Bilingual Street Names

An interactive research site examining how English and Chinese road terms
and proper names correspond across 4,557 Hong Kong street names.

**[Explore the website](https://ellaleeforcuhk.github.io/hk-street-names/)**

## About the project

Street names are often treated as single bilingual units, but their generic
road terms (for example, *Street* or *Road*) and proper names raise different
translation questions. This project separates the two components and examines
their correspondence at corpus scale.

The site includes:

- **Learning Report** — origin, background, research gap, questions, method,
  analysis, conclusion and reflection.
- **AI Use Declaration** — the AI tools used, their role in the workflow and
  the checks completed by hand.
- **Codebook** — definitions, decision rules, examples and boundary cases for
  the classification system.
- **Search and data exploration** — tools for browsing the full corpora.
- **Interactive visualisations** — word clouds, treemaps, chord diagrams,
  networks, Sankey diagrams, sunbursts and classification overviews.

## Data and method

The derived research corpus contains **4,557 street-name records**. Each record
was categorised using the project codebook and checked manually. The corpus is
divided into separate datasets for road terms and proper names so that each
translation problem can be analysed independently.

The analysis focuses on recurring patterns rather than isolated examples,
including:

- the range of English and Chinese road terms;
- non-one-to-one correspondences between the two languages;
- phonetic, semantic and mixed strategies in proper-name translation;
- relationships among translation methods, naming direction and semantic
  adjustment.

## Website structure

| Page | Purpose |
| --- | --- |
| [Home](https://ellaleeforcuhk.github.io/hk-street-names/) | Project overview and entry points |
| [Learning Report](https://ellaleeforcuhk.github.io/hk-street-names/report.html) | Full project narrative and findings |
| [AI Use Declaration](https://ellaleeforcuhk.github.io/hk-street-names/ai.html) | Transparent account of AI use |
| [Codebook](https://ellaleeforcuhk.github.io/hk-street-names/codebook.html) | Categories, rules and examples |
| [Street-name search](https://ellaleeforcuhk.github.io/hk-street-names/search.html) | Search the complete corpus |
| [Road terms](https://ellaleeforcuhk.github.io/hk-street-names/road-visualizations.html) | Road-term analysis |
| [Proper names](https://ellaleeforcuhk.github.io/hk-street-names/proper-visualizations.html) | Proper-name analysis |

The interface supports English and Traditional Chinese, with English as the
default language.

## Technology

The website is built with standard HTML, CSS and JavaScript, using D3 and
Plotly for data visualisation. It is published as a static site through GitHub
Pages.

## Repository contents

Only the files required to run the public website are included in this
repository:

```text
*.html
assets/
data/
```

Source spreadsheets, working scripts and intermediate files are kept outside
the published repository.

---

## 計劃簡介

本網站以 4,557 條香港街道名稱作為研究語料，分別考察中英文道路通名與專名的
對應關係，並透過互動圖表呈現翻譯模式、分類方法及主要發現。

網站包含學習報告、AI 使用聲明、Codebook、全文檢索與互動視覺化，並提供英文及
繁體中文介面。
