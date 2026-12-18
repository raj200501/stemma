# Origins: Cornell Tech Product Studio

Stemma started in **TECH 5900 Product Studio** at Cornell Tech in New York City, in fall 2026. It is a joint collaboration between **Unser Jaffry** and **Raj Kashikar**, developed with **Viha Srinivas** as Team 709 (Section 7).

## The course

Product Studio puts students from different Cornell Tech programs on small teams and gives each team a real-world challenge. Over one semester, teams go from customer discovery to a working product through six milestones and four all-day Maker Days, ending at Demo Day on December 4, 2026.

## The challenge

Team 709's prompt was:

> **How might we improve how conditions get diagnosed?**

## The idea

Family history is one of the cheapest diagnostic tools medicine has, and one of the least reliable. Doctors need to know **which relative, which condition, and at what age**, because guidelines turn on exactly those details (a parent's heart attack before 55 means something very different from one at 80). In practice, that history is written from memory on an intake form, minutes before the visit. Patients know "heart problems run in the family". They rarely know who, what, or when.

Unser proposed the idea: instead of asking one person to remember everyone's history, **let the family answer**. The patient builds a three-generation tree before the visit. Relatives answer for themselves from a text link, with no account. Every fact keeps who said it and how sure they are. When answers disagree, both are kept instead of one quietly winning. The doctor gets a single page they can use.

## What we set out to do

- **Make the history structured.** Side of family, relationship and age at onset are built into the tree, so a grandparent can't end up on the wrong side and "early" can actually be checked.
- **Keep every fact honest.** Each answer carries its source (the patient, the relative, or a patient-portal record) and its status in plain words: Known · Reports disagree · Unknown · Chose not to share · Not asked yet.
- **Respect the relatives.** Each person owns their own answers, can decline, and can share a single condition from their own portal instead of handing over records.
- **Keep advice with the clinician.** The patient sees facts and questions to ask. Guideline criteria appear only on the care team's copy, never as a risk score for the patient.

## What we did in the course

- **21 discovery interviews** with patients, physician assistants, an ER doctor, a genetics counselor, an internist and a nurse. The research write-up the product is built on is in [`research.md`](research.md).
- **A working prototype**, running on made-up data only: tree builder, relative invite flow, a patient-portal connection to a public test server, a one-page patient summary and a care-team copy.
- **A business case.** We pitched a first focus on independent NYC cardiology groups and named our riskiest assumption (that a practice would pay), along with the cheapest test for it. The pitch, the value-creation analysis and the Miro boards are in [`archive/`](archive/README.md).

## Who did what

- **Unser Jaffry** proposed the concept and presented the market and feasibility case ("Will people buy it?" and "Can we make it?") at Maker Day 2.
- **Raj Kashikar** designed and built the software, from the first prototype through the open-source release.
- **Viha Srinivas** worked on the product with the team as Team 709 and presented the product walkthrough at Maker Day 2.

The team ran the interviews, milestones and Maker Days together.

## After the course

In December 2026, Stemma 1.0 was released as free, open-source software: local-first, encrypted in the browser, and self-hostable, with no account and no server that ever sees a family's data. The startup material from the course (pilot pricing, the pitch pages) was moved to [`archive/`](archive/README.md). See the [changelog](../CHANGELOG.md) for details.
