# Niyyah — One App for Deen and Daily Life

An all-in-one Islamic productivity and spiritual companion combining Salaat prayer times and Qibla compass, tasks and goals, smart reminders, habit and Dhikr tracking, and a Quran reading log, as a web + mobile PWA.

## Why I Built It

I was tired of switching between five different apps to manage my daily routine and stay consistent with my prayers, so I designed one clean workspace to bring deen and day together.

## Features

- Prayer times and Qibla compass
- Tasks and goals
- Smart reminders
- Habit and Dhikr tracking
- Quran reading log
- Dark mode
- Web + mobile PWA

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Firebase, vite-plugin-pwa
- **Backend:** Node.js, Express, TypeScript, Prisma, PostgreSQL, Firebase Admin, web-push, Zod

## Project Structure

- `frontend/` — React + TypeScript PWA (Vite + Tailwind CSS)
- `backend/` — Node.js + Express + TypeScript API (Prisma + Firebase Admin)

## How to Run Locally

Copy the example environment files and set your own values:

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Never commit a `.env` file.

Start the backend:

```bash
cd backend
npm install
npm run dev
```

Start the frontend in a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

## Author

Nadia Mahak

- Portfolio: https://portfolio-seven-flax-61.vercel.app
- GitHub: https://github.com/supersmartva-hue

---

## Project Specification

# Smart Productivity & Salah Reminder Platform

## Project Vision

Build a modern, intelligent, responsive web application that helps users manage tasks, reminders, habits, focus sessions, deadlines, productivity analytics, and optional prayer reminders from a single platform.

The application should be useful for both Muslims and non-Muslims.

Prayer-related functionality must be optional and can be enabled or disabled from user settings.

The application must feel intelligent without using any external AI APIs.

Do NOT use:

* OpenAI API
* Claude API
* Gemini API
* Anthropic API
* Any LLM API

Instead, build a Smart Productivity Engine using:

* JavaScript Algorithms
* Scoring Systems
* Scheduling Logic
* User Behavior Tracking
* Automation Rules

---

# Main Goal

Create a unified productivity platform that combines:

* Task Management
* Smart Reminders
* Habit Tracking
* Calendar Planning
* Focus Mode
* Productivity Analytics
* Optional Salah Reminders
* Smart Scheduling
* User Behavior Insights

---

# Tech Stack (Free-Friendly)

## Frontend

* React 18
* TypeScript
* Vite
* Tailwind CSS
* Shadcn UI
* React Router
* TanStack Query
* Recharts

## Backend

* Node.js
* Express.js

## Database

* PostgreSQL

## Authentication

* JWT Authentication
* Email & Password Login

(No Clerk)

## Prayer Times

* AlAdhan API

## Notifications

* Browser Notifications API
* Firebase Cloud Messaging (Optional Future Upgrade)

## Hosting

### Development

* Frontend: Localhost
* Backend: Localhost
* Database: Local PostgreSQL

### Production

* Vercel (Frontend)
* Supabase (Database)

---

# Application Modules

## 1. Authentication System

Features:

* Sign Up
* Login
* Logout
* Forgot Password
* Email Verification
* JWT Authentication
* Protected Routes
* Session Management

---

## 2. User Profile

Store:

* Name
* Email
* Country
* City
* Time Zone
* Theme Preference
* Notification Settings
* Prayer Settings

Users can update profile anytime.

---

# 3. Dashboard

Display:

* Today's Tasks
* Upcoming Reminders
* Overdue Tasks
* Habit Progress
* Productivity Summary
* Weekly Statistics
* Next Prayer (if enabled)

---

# 4. Task Management

Task Fields:

* Title
* Description
* Category
* Priority
* Due Date
* Due Time
* Estimated Duration
* Notes

Task Actions:

* Create
* Edit
* Delete
* Duplicate
* Archive
* Restore
* Mark Complete

Task Status:

* Pending
* In Progress
* Completed
* Overdue
* Archived

---

# 5. Categories

Default Categories:

* Study
* Work
* Personal
* Health
* Family
* Finance
* Religious
* Other

Users Can:

* Create Category
* Edit Category
* Delete Category

---

# 6. Subtasks

Each task can contain subtasks.

Example:

Task:
Build Website

Subtasks:

* Research
* Design
* Frontend
* Backend
* Testing
* Deployment

Display completion percentage.

---

# 7. Notes & Attachments

Each task can contain:

* Notes
* URLs
* Images
* PDF Attachments

---

# 8. Smart Reminder System

Reminder Types:

* One-Time
* Daily
* Weekly
* Monthly
* Custom

Reminder Actions:

* Complete
* Snooze
* Skip
* Reschedule

Snooze Options:

* 5 Minutes
* 10 Minutes
* 15 Minutes
* 30 Minutes
* 1 Hour
* Custom

---

# 9. Intelligent Notification Engine

Automatically create reminder checkpoints.

Low Priority:

* At Due Time

Medium Priority:

* 30 Minutes Before
* At Due Time

High Priority:

* 2 Hours Before
* 30 Minutes Before
* At Due Time

Urgent Priority:

* 1 Day Before
* 2 Hours Before
* 30 Minutes Before
* At Due Time

---

# 10. Smart Productivity Engine

(No AI APIs)

## Smart Priority Score

Calculate priority using:

* Due Date
* Due Time
* Priority Level
* Task Age
* Completion History

Automatically sort tasks.

---

## Smart Rescheduling

If task becomes overdue:

* Detect overdue task
* Suggest next available day
* Suggest available time slot
* One-click reschedule

---

## Workload Balancer

Analyze daily workload.

If one day is overloaded:

Suggest moving tasks to lighter days.

---

## Productivity Pattern Detection

Track:

* Most Productive Hours
* Most Productive Days
* Most Completed Categories

Generate insights such as:

"You usually complete study tasks between 7 PM and 10 PM."

---

## Smart Daily Planner

Generate:

* Today's Tasks
* Important Deadlines
* Upcoming Reminders
* Habit Goals
* Prayer Times (if enabled)

---

# 11. Salah Module (Optional)

Users can enable or disable.

Use:

AlAdhan API

Display:

* Fajr
* Dhuhr
* Asr
* Maghrib
* Isha

Features:

* Prayer Dashboard
* Next Prayer Countdown
* Prayer Notifications
* Prayer Schedule

Settings:

* Enable/Disable Prayer Reminders
* Notification Time
* Notification Sound

---

# 12. Habit Tracking

Track:

* Exercise
* Reading
* Water Intake
* Study
* Quran Reading
* Meditation

Custom Habits Supported

Features:

* Daily Streaks
* Weekly Streaks
* Monthly Streaks
* Habit Statistics

---

# 13. Focus Mode

Features:

* Pomodoro Timer
* Deep Work Sessions
* Focus Sessions
* Break Reminders

Modes:

* 25/5
* 50/10
* Custom

---

# 14. Calendar

Views:

* Day View
* Week View
* Month View

Display:

* Tasks
* Deadlines
* Reminders
* Habits
* Prayer Times

---

# 15. Analytics Dashboard

## Productivity Analytics

* Tasks Created
* Tasks Completed
* Completion Rate
* Overdue Tasks
* Productivity Trends

## Habit Analytics

* Habit Completion Rate
* Streaks
* Progress

## Reminder Analytics

* Reminder Response Rate
* Snooze Rate
* Missed Reminders

## Productivity Insights

Generate insights from user behavior.

---

# 16. Search & Filters

Global Search

Search:

* Tasks
* Categories
* Habits

Filters:

* Completed
* Pending
* Overdue
* Archived
* Priority
* Date

---

# 17. Notification Center

Store:

* Task Notifications
* Reminder Notifications
* Prayer Notifications
* System Notifications

Users can:

* Mark Read
* Delete Notifications

---

# 18. Settings

Settings:

* Theme
* Notifications
* Prayer Preferences
* Privacy Preferences

---

# Database Tables

Create scalable PostgreSQL tables for:

* Users
* Tasks
* Subtasks
* Categories
* Reminders
* Habits
* Habit Logs
* Notifications
* Productivity Logs
* User Preferences

Use:

* Foreign Keys
* Indexes
* Cascading Deletes

---

# Security Requirements

Implement:

* JWT Authentication
* Password Hashing (bcrypt)
* Protected Routes
* Input Validation
* SQL Injection Protection
* Rate Limiting
* Secure Environment Variables

---

# UI/UX Requirements

Inspired by:

* Notion
* Todoist
* TickTick
* Linear

Requirements:

* Modern Design
* Responsive Design
* Mobile Friendly
* Dark Mode
* Light Mode
* Fast Loading
* Accessibility Support

Use:

* Tailwind CSS
* Shadcn UI
* Lucide Icons

---

# Build Order

1. Project Setup
2. Authentication
3. Database Setup
4. Task CRUD
5. Categories
6. Subtasks
7. Reminders
8. Salah Module
9. Habit Tracking
10. Smart Productivity Engine
11. Analytics Dashboard
12. Focus Mode
13. Calendar
14. Notification Center
15. Settings
16. UI Polish
17. Deployment

---

# Important Restrictions

Do NOT Build:

* Mobile App
* Desktop App
* Admin Panel
* AI Chatbot
* AI API Integrations

Phase 1 must be a complete Web Application.

Write clean, scalable, production-quality code with proper folder structure, reusable components, TypeScript types, error handling, loading states, responsive design, and best software engineering practices.
