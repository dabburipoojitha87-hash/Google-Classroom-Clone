# 🎓 Cloud-Based Classroom Management System


<img width="1919" height="1069" alt="image" src="https://github.com/user-attachments/assets/670e9419-3456-4c4b-ade7-d1d27f35490b" />


A dynamic, full-stack web application inspired by Google Classroom. Designed to empower educators to create virtual classrooms, assign and grade tasks, and provide a seamless submission environment for students.

**🌐 Live Demo:** [https://google-classroom-clone-mocha.vercel.app](https://google-classroom-clone-mocha.vercel.app/dashboard)  
**📂 GitHub Repository:** [dabburipoojitha87-hash/Google-Classroom-Clone](https://github.com/dabburipoojitha87-hash/Google-Classroom-Clone)

---

## ✨ Features

### 👨‍🏫 Teacher Role
- **Classroom Management**: Create and manage classes. System auto-generates unique shareable class codes.
- **Assignments**: Create tasks with titles, descriptions, specific deadlines, and optional reference file attachments.
- **Grading Workflow**: View all student submissions sorted chronologically. Provide numerical scores (0-100) and written feedback.
- **Real-Time Dashboards**: Track student counts, open assignments, and pending grading queue.

### 👩‍🎓 Student Role
- **Enrollment**: Join classes seamlessly using a teacher’s unique 6-character class code.
- **Task Management**: Keep track of upcoming deadlines, pending assignments, and graded work.
- **File Submission**: Upload project files directly to an assignment via a drag-and-drop cloud interface. Resubmit files anytime before the deadline closes.
- **Review Feedback**: Review graded assignments along with teacher notations.

### 🛡️ Core Infrastructure & UI
- **Secure Authentication**: Complete student/teacher lifecycle with encrypted passwords (SHA-256 local verification against Supabase).
- **Muted-Green Dark Theme**: Gorgeous, glassmorphism-inspired dark UI utilizing a highly professional `.index.css` global token system.
- **Animations**: Fluid page transitions and micro-interactions utilizing Framer Motion.
- **Toast Notifications**: Built-in, clean notification system for all database and interaction feedback.

---

## 🛠️ Tech Stack

This project was built focusing on modern Web and Cloud Application architectures:

- **Frontend:** [React.js](https://react.js.org/) (via Vite for lightning-fast HMR)
- **Routing:** [React Router v6](https://reactrouter.com/)
- **Animations:** [Framer Motion](https://www.framer.com/motion/)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Backend as a Service (BaaS):** [Supabase](https://supabase.com/)
  - **Database:** Fully managed PostgreSQL (DBaaS)
  - **Storage:** S3-compatible File Storage (Storage as a Service)
  - **Security:** Extensive Row Level Security (RLS) policies

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+)
- A [Supabase](https://supabase.com/) account for database and storage setup.

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/dabburipoojitha87-hash/Google-Classroom-Clone.git
   cd Google-Classroom-Clone
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   Create a `.env` file in the root directory and add your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your-supabase-url
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` to view the app in your browser.

---

## ☁️ Supabase Configuration

This application expects a specific schema inside your Supabase project.

### 1. Database Tables
- `users`: Tracks `user_id`, `name`, `email`, `password_hash`, `role` (student/teacher).
- `classes`: `class_id`, `teacher_id`, `class_name`, `class_code`.
- `enrollments`: Mapping of `student_id` to `class_id`.
- `assignments`: `assignment_id`, `class_id`, `title`, `description`, `deadline`.
- `submissions`: `submission_id`, `assignment_id`, `student_id`, `file_url`, `grade`.
- `grades`: `grade_id`, `submission_id`, `marks`, `feedback`.

### 2. Storage Buckets
Create a generic storage bucket named **`submissions`** and set it to **Public**.

### 3. Row Level Security (RLS)
The app requires unrestricted read/write configurations to handle the demo lifecycle seamlessly.
You can disable RLS completely across the tables using the Supabase SQL Editor:
```sql
ALTER TABLE submissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE classes DISABLE ROW LEVEL SECURITY;
ALTER TABLE enrollments DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Delete Cascading support
ALTER TABLE submissions
  DROP CONSTRAINT IF EXISTS submissions_assignment_id_fkey,
  ADD CONSTRAINT submissions_assignment_id_fkey
  FOREIGN KEY (assignment_id)
  REFERENCES assignments(assignment_id)
  ON DELETE CASCADE;

-- Storage List Access
DROP POLICY IF EXISTS "Public Storage Access" ON storage.objects;
CREATE POLICY "Public Storage Access" ON storage.objects FOR ALL USING (true) WITH CHECK (true);
UPDATE storage.buckets SET public = true WHERE id = 'submissions';
```

---

*Custom-built for demonstrating Full-Stack Cloud SaaS architecture and clean frontend design principles.*
