# SIKARU: A CLASSROOM-FIRST EARLY LEARNING APPLICATION

## Semester Project Proposal

**Submitted to:** Kathmandu University  
**Prepared by:** [Student Name]  
**Student ID:** [Student ID]  
**Department / Programme:** [Programme Name]  
**Supervisor:** [Supervisor Name]  
**Date:** 29 November 2026  
**Location:** Kathmandu, Nepal

---

## Abstract

Sikaru is a browser-based learning application intended for children approximately three to seven years old. It is designed for a shared classroom display, such as a television or interactive board: a teacher selects an activity, one child interacts at the front of the room, and classmates can follow the visual explanation. The application brings together early mathematics, level-based puzzles, and a guided tracing canvas for pre-writing strokes, shapes, numerals, and letters.

The project addresses the need for short, visible, hands-on learning activities that can be guided by a teacher and used where each child may not have an individual device. Sikaru emphasizes direct manipulation, large controls, brief instructions, multiple visual representations, and gentle feedback. Its current prototype includes several mathematics activities, puzzle levels, tracing content, browser-local progress, bundled content fallback, and installable web-app support. Accounts, cloud progress synchronization, Nepali numerals, content validation by classroom educators, and verified offline performance on physical classroom devices remain outside the completed implementation.

The project will refine and evaluate the prototype through requirements review, incremental development, functional and accessibility checks, content review, and device-based trials. The intended outcome is a coherent, usable educational prototype with clearly documented capabilities and limitations. Educational impact will be treated as a question for future classroom study, not as an outcome assumed by this proposal.

**Keywords:** early learning, mathematics, Nepali, tracing, classroom technology, progressive web application

## 1. Introduction

Young children develop early mathematical, visual, language, and motor skills through guided exploration and practice. In many classrooms, a shared television or smartboard is available even when individual tablets are not. A shared display can make an activity visible to a group, but the activity must be easy to start, readable from a distance, and simple enough for a child to use with an adult nearby.

Sikaru is designed for this setting. A teacher opens a short activity, invites a child to the display, and guides the child through a visual task. The child can count or combine objects, solve a puzzle, or practice tracing. The interface uses short prompts and direct actions so that children with emerging reading skills can participate.

The project is a learning aid, not a replacement for teachers, physical learning materials, paper-based handwriting practice, or a complete curriculum. Its value must be established through correct content, understandable interactions, and evidence from testing.

### 1.1 Problem Statement

Young learners need opportunities to explore ideas rather than only select answers. In a classroom with a shared screen, an activity can fail if the instructions are difficult to read, the controls are too small, or the child cannot see how an action relates to the learning goal. A tracing activity can also mislead if the displayed letter form or stroke sequence has not been reviewed by a knowledgeable educator.

Many digital activities assume individual devices, stable connectivity, or independent reading. Teachers may need to manage the device and explain the activity while also keeping the class involved. Sikaru addresses this design problem by combining visual demonstrations, child-controlled interactions, brief feedback, and a teacher-guided shared-screen flow. The project must also be clear about its limits: current progress is stored locally in the browser, and offline behavior has not yet been validated on all intended devices.

### 1.2 Aim

To develop and evaluate Sikaru as a classroom-oriented web application that provides young children with visual, hands-on practice in foundational mathematics, puzzles, and early writing.

### 1.3 Objectives

1. Present counting and arithmetic through concrete visual representations and guided interaction.
2. Provide puzzle activities that progress from matching and sorting to patterns and shape placement.
3. Provide a tracing sequence from pre-writing strokes toward shapes, numerals, and letters.
4. Give immediate, gentle feedback and allow children to retry without penalty.
5. Support large-screen use with touch, stylus, and mouse input.
6. Preserve progress locally and provide a user-controlled JSON export and restore path.
7. Load bundled learning content when the optional content database is unavailable.
8. Verify the prototype through functional, content, accessibility, and device-based checks.

## 2. Scope of the Project

### 2.1 Functional Scope

The project covers:

- A home page that provides access to Math, Puzzles, and Trace modules.
- Counting, addition, subtraction, multiplication, and sharing or division activities, with visual ways to explore mathematical ideas.
- Puzzle activities including matching, shape placement, and level progression.
- A tracing canvas for pre-writing forms, shapes, English digits and capital letters, and Nepali forms included in the current content set.
- Guided activity stages, hints, retry behavior, and star-based results where implemented.
- Browser-local progress records, personal bests, and JSON export and restore.
- Bundled JSON content and an optional MongoDB-backed content API.
- A responsive web interface and installable PWA shell.

### 2.2 Technical Scope

The current application uses Next.js App Router, React, TypeScript, Tailwind CSS, Zod validation, Vitest, and MongoDB/Mongoose for optional learning-content reads. Learning content is also bundled as JSON. Activity and scoring logic runs in the application, and progress is stored in browser-local storage. A service worker and web manifest support installation and caching.

### 2.3 Limitations and Exclusions

- Accounts, learner profiles, cloud progress storage, and cross-device synchronization are not currently implemented.
- Browser-local progress can be lost if browser site data is cleared; users need an exported backup to preserve it independently.
- Nepali numerals and some planned content remain incomplete.
- Letter forms, labels, and stroke paths require review by a Nepali-language educator before they are treated as curriculum-approved.
- Offline availability depends on which resources have been cached; reliable offline behavior must be verified on the target devices.
- The proposal does not claim measured improvement in learning outcomes.
- Voice features, teacher dashboards, parent reports, and adaptive machine learning are future work.

## 3. Background and Literature Review

Early mathematics guidance recommends helping young children make sense of mathematical ideas through meaningful experiences and representations. The What Works Clearinghouse practice guide *Teaching Math to Young Children* addresses early mathematics instruction in preschool, prekindergarten, and kindergarten. This supports Sikaru’s use of visible quantities, objects, and actions as part of early mathematics activities.

Research on educational applications emphasizes that an app should connect interaction to a learning goal. Active engagement, meaningful content, and social interaction are relevant to a shared classroom display, where a teacher and peers can discuss the child’s choices. Sikaru therefore treats the teacher as part of the activity rather than assuming that the child will use the application alone.

Handwriting involves more than recognizing a finished glyph. Children practice movement, form, and repeated production. Sikaru’s tracing module provides a digital practice surface and feedback, but the available research does not establish that this particular application improves handwriting. The digital activity should complement educator guidance and paper-based practice. Nepali letter forms and stroke paths also require local review; technically valid templates do not by themselves establish correct teaching sequences.

These sources inform the design but do not prove the effectiveness of Sikaru. The project will evaluate whether the interactions are understandable, the content is accurate, and the prototype works reliably in its intended setting.

## 4. System Architecture

Sikaru is organized into the following layers:

1. **Presentation layer:** Next.js and React pages for the home screen and learning modules.
2. **Activity layer:** Math, puzzle, and tracing interactions, including their activity state and visual feedback.
3. **Learning engine:** TypeScript logic for geometry, tracing scores, activity rules, and progress calculations.
4. **Content layer:** Bundled JSON files, validated before use; an optional API can retrieve content from MongoDB.
5. **Local progress layer:** Browser storage for attempts and best results, with JSON export and restore.
6. **Offline and installation layer:** Web manifest and service worker for installability and caching.

Typical activity flow: the user selects a module and task; the application loads and validates the content; the child performs an action; the activity logic checks it; the interface presents feedback; and a completed result is stored locally. When remote content is unavailable, the application can use bundled content where supported.

## 5. Methodology

An iterative Agile approach will be used. Work will be divided into short phases, with each phase ending in a review of implemented behavior and remaining risks.

### 5.1 Project Phases

1. **Requirements review:** confirm target users, project boundary, and acceptance criteria.
2. **System and interface design:** review activity flows, data formats, accessibility, and large-screen layouts.
3. **Incremental implementation:** refine each module and its shared components in small steps.
4. **Content review:** check activity labels, mathematical examples, Nepali glyphs, and tracing paths with suitable reviewers.
5. **Verification:** perform unit, integration, route, accessibility, and representative interaction checks.
6. **Device evaluation:** check responsive behavior and offline scenarios on agreed hardware.
7. **Release preparation:** resolve critical issues, document limitations, prepare a demonstration, and complete the final report.

### 5.2 Evaluation Measures

Evaluation will record whether representative tasks can be completed, whether prompts are understood, whether feedback matches the activity state, whether progress survives a browser restart, and which routes remain available during offline trials. Any formative user sessions should use appropriate adult supervision and consent, avoid collecting unnecessary personal data, and be reported as usability evidence rather than proof of learning gains.

## 6. Target Users and Use Cases

### 6.1 Target Users

- **Children aged approximately 3–7:** primary participants in short, guided learning activities.
- **Teachers and caregivers:** select tasks, guide children, and interpret feedback.
- **Classmates:** follow the activity on a shared display and participate through discussion.

### 6.2 Major Use Cases

1. **Practice a math idea:** a child watches a visual example, builds or manipulates a representation, and completes a related task.
2. **Complete a puzzle:** a child matches or positions shapes and receives visible feedback.
3. **Practice a stroke or character:** a child follows a guide on the tracing canvas and reviews the result.
4. **Review progress:** an adult checks locally stored results or exports a backup.
5. **Continue with bundled content:** a user opens supported activities when the optional content database is unavailable.

## 7. Expected Outcomes

The expected result is a coherent educational prototype in which users can reach and complete representative activities in all three modules. The application should provide understandable visual interactions, predictable feedback, and reliable local progress handling. Bundled content should allow supported learning activities to remain available without a database connection.

The project will also produce a documented test record covering functionality, content review, accessibility, and offline behavior on the devices actually tested. Any learning benefit remains a hypothesis for future classroom evaluation.

## 8. Conclusion

Sikaru proposes a shared-screen learning application that combines early mathematics, puzzles, and tracing in a child-oriented interface. Its design emphasizes visible concepts, direct child action, short prompts, and gentle retry behavior. The current repository provides a working foundation, while content validation, offline verification, account features, and some planned learning activities remain incomplete.

The project will be considered successful when the agreed prototype scope is implemented, representative activities pass their acceptance checks, content has received appropriate review, and the remaining limitations are reported accurately. This proposal describes a testable educational software project; it does not assume that the application alone produces improved learning outcomes.

## References

- Hirsh-Pasek, K., Zosh, J. M., Golinkoff, R. M., Gray, J. H., Robb, M. B., & Kaufman, J. (2015). Putting education in “educational” apps: Lessons from the science of learning. *Psychological Science in the Public Interest, 16*(1), 3–34. https://doi.org/10.1177/1529100615569721
- National Research Council. (2009). *Mathematics Learning in Early Childhood: Paths Toward Excellence and Equity*. The National Academies Press. https://doi.org/10.17226/12519
- National Association for the Education of Young Children & National Council of Teachers of Mathematics. (2010). *Early Childhood Mathematics: Promoting Good Beginnings*. https://www.naeyc.org/sites/default/files/globally-shared/downloads/PDFs/resources/position-statements/psmath.pdf
- What Works Clearinghouse. (2013). *Teaching Math to Young Children*. Institute of Education Sciences. https://ies.ed.gov/ncee/wwc/PracticeGuide/18
- World Wide Web Consortium. (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/

## Project Documents Consulted

Sikaru `README.md`, `docx/PRD.md`, `docx/ARCHITECTURE.md`, `docx/DESIGN.md`, `docx/PHASES.md`, and the current application and content files. Where planning notes differ from the current repository, the checked-in implementation and README are treated as the current baseline.
