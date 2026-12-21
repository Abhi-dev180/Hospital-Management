# 30-DAY DEVELOPMENT ROADMAP: MERGED FRONTEND AND BACKEND TASKS

## OVERVIEW
- Module 1: Digital EMR and e-Prescriptions (Days 1 to 10)
- Module 2: Diagnostic Lab Report System (Days 11 to 20)
- Module 3: Live OPD Queue and Token Display (Days 21 to 30)

---

## MODULE 1: DIGITAL EMR AND E-PRESCRIPTIONS (DAYS 1 TO 10)

- [x] Day 1: Schema Setup and Navigation Structure
  - Backend: Create Supabase SQL tables for `prescriptions`, `prescription_items`, and `patient_medical_history` with foreign keys referencing `appointment_id`, `doctor_id`, `patient_id`, and `hospital_id`.
  - Frontend: Set up `src/pages/prescriptions/` directory, register prescription routes in `App.jsx`, and add the "Prescriptions" tab to `AdminLayout.jsx` and `DashboardTabs.jsx`.
  - Daily Outcome: Database tables ready, and navigation links visible in both admin and patient portals.

- [x] Day 2: Basic Prescription Form and Creation Endpoint
  - Backend: Implement `POST /api/prescriptions` with validation middleware to insert prescription metadata (vitals, clinical diagnosis, notes).
  - Frontend: Build doctor prescription creation layout (`AdminCreatePrescription.jsx`) featuring patient summary card (name, age, gender, appointment details) and input fields for vitals and diagnosis.
  - Daily Outcome: Doctor can fill in clinical notes and vitals, and successfully submit them to the database.

- [x] Day 3: Dynamic Medicine Repeater and Medication Search
  - Backend: Implement `GET /api/prescriptions/medicines/search` endpoint to provide autocompletion for common drug names, forms, and standard strengths.
  - Frontend: Build dynamic medicine repeater table (`PrescriptionMedicineTable.jsx`) allowing doctors to add/remove rows with fields: Drug Name, Dosage, Frequency (1-0-1, etc.), Duration (days), and Food Timing.
  - Daily Outcome: Doctor can dynamically add multiple medications with search suggestions in the prescription form.

- [x] Day 4: PDF Template Generation and In-App Preview
  - Backend: Build `services/prescriptionPdfService.js` using `pdfkit` to generate official branded prescription PDF layout (hospital header, doctor details, patient metadata, structured Rx table, doctor sign-off).
  - Frontend: Build `PrescriptionPreviewModal.jsx` displaying live visual preview of the generated prescription layout with a print shortcut before final submission.
  - Daily Outcome: Doctor can preview the rendered prescription document on screen prior to saving.

- [x] Day 5: Patient Prescription History and List View
  - Backend: Implement `GET /api/prescriptions/patient/:patientId` with JWT user authorization checks to return all historical prescriptions for a given patient.
  - Frontend: Build patient prescription history screen (`UserPrescriptions.jsx`) inside the patient portal, displaying past consultation cards with date, doctor name, department, and diagnosis.
  - Daily Outcome: Patients can view a complete list of all previous prescriptions issued to them.

- [x] Day 6: Prescription PDF Download API and Action Button
  - Backend: Implement `GET /api/prescriptions/:id/download` returning a direct binary PDF stream with headers `Content-Type: application/pdf` and `Content-Disposition: attachment`.
  - Frontend: Add a "Download PDF" button on prescription cards in both doctor and patient dashboards with loading state and toast feedback.
  - Daily Outcome: Both doctors and patients can download the official prescription PDF with one click.

- [x] Day 7: External Past Medical Records Upload
  - Backend: Implement `POST /api/medical-records/upload` using `multer` and Cloudinary to store external documents (past discharge summaries, X-rays, external test sheets).
  - Frontend: Build file uploader component (`MedicalHistoryUploader.jsx`) in user profile with drag-and-drop support, file type validation (PDF/JPG/PNG), and upload progress bar.
  - Daily Outcome: Patients can upload and maintain external health records in their medical history.

- [x] Day 8: Prescription Drafts and Finalization Lock
  - Backend: Implement `PUT /api/prescriptions/:id` for updating draft prescriptions and `PATCH /api/prescriptions/:id/finalize` to permanently lock records against tampering.
  - Frontend: Add status indicators (`Draft`, `Finalized`) and conditionally toggle between editable form and read-only view in the doctor management screen.
  - Daily Outcome: Prescriptions cannot be modified once marked as Finalized by the attending doctor.

- [x] Day 9: Automated Email Notification with PDF Attachment
  - Backend: Integrate `services/emailService.js` to automatically dispatch an email containing the generated prescription PDF attachment when prescription status changes to Finalized.
  - Frontend: Display email delivery status badge in the doctor prescription dashboard and provide a "Resend Email" button.
  - Daily Outcome: Patients receive their prescription PDF directly in their email inbox upon completion of consultation.

- [x] Day 10: EMR Module Testing, Mobile Optimization, and Polish
  - Backend: Write integration tests for prescription CRUD lifecycle, verify Supabase Row Level Security (RLS) rules, and optimize database queries.
  - Frontend: Audit mobile and tablet responsiveness of prescription forms and tables, verify error boundaries, and add empty state illustrations.
  - Daily Outcome: Module 1 is fully tested, mobile-ready, and operational.

---

## MODULE 2: DIAGNOSTIC LAB REPORT SYSTEM (DAYS 11 TO 20)

- [x] Day 11: Lab Test Catalog Schema and Navigation Shell
  - Backend: Create Supabase SQL tables for `lab_categories`, `lab_tests`, `lab_orders`, and `lab_test_results` with columns for normal reference ranges (min, max, units).
  - Frontend: Create `src/pages/lab/` and `src/components/lab/` directory structure, and add "Lab Management" link in `AdminLayout.jsx`.
  - Daily Outcome: Database schema deployed and lab navigation tab accessible in admin portal. 

- [x] Day 12: Lab Test Catalog CRUD and Admin Management UI
  - Backend: Implement endpoints: `GET /api/lab-tests`, `POST /api/lab-tests`, `PUT /api/lab-tests/:id`, and `DELETE /api/lab-tests/:id` with hospital admin authentication.
  - Frontend: Build Admin Lab Catalog table (`AdminLabCatalog.jsx`) displaying test name, category, turnaround time, sample type, and price with Add/Edit modals.
  - Daily Outcome: Hospital admins can create, update, and manage diagnostic test packages and pricing.

- [x] Day 13: Lab Booking Integration into User Appointment Flow
  - Backend: Implement `POST /api/lab-orders` endpoint handling sample collection choice (Home Collection vs Hospital Visit) and linking with existing payment flow.
  - Frontend: Update `UserBookAppointment.jsx` lab test mode to fetch live test catalog from backend and collect home address details when home collection is selected.
  - Daily Outcome: Patients can select diagnostic tests from the live catalog and book them with payment integration.

- [x] Day 14: Lab Orders Workbench for Staff and User Order List
  - Backend: Implement `GET /api/lab-orders/admin` with filters (`hospital_id`, `status`, `search`) and `GET /api/lab-orders/my-orders` for patient access.
  - Frontend: Build Lab Orders Workbench (`AdminLabOrders.jsx`) for lab technicians to view incoming sample requests, and create order list view in patient dashboard.
  - Daily Outcome: Lab s taff can view all pending tests, and patients can track their placed lab bookings.

- [x] Day 15: Sample Collection Tracking and Status Stepper
  - Backend: Implement `PATCH /api/lab-orders/:id/status` to transition orders through: `Order Placed` -> `Sample Collected` -> `In Analysis` -> `Report Ready` -> `Delivered`.
  - Frontend: Build visual 5-stage status stepper component (`LabStatusTracker.jsx`) with quick-action buttons for technicians to advance order status.
  - Daily Outcome: Technicians can update sample tracking state with one click, reflected immediately on the patient screen.

- [x] Day 16: Parameter Results Entry and Out-of-Range Highlighting
  - Backend: Implement `POST /api/lab-orders/:id/results` endpoint to accept array of test parameters and automatically calculate `is_abnormal` flag based on reference ranges.
  - Frontend: Build Lab Result Entry form (`AdminLabResultEntry.jsx`) that automatically flags and visually highlights entered values in red if they exceed normal limits.
  - Daily Outcome: Technicians can key in lab values with automatic detection of abnormal patient health metrics.

- [x] Day 17: Official Lab Report PDF Generation and In-App Viewer
  - Backend: Build `services/labReportPdfService.js` with `pdfkit` to generate official diagnostic report containing lab accreditation header, parameter comparison table, and pathologist sign-off.
  - Frontend: Build `LabReportPreviewModal.jsx` displaying the generated PDF report with direct print and download controls.
  - Daily Outcome: System automatically compiles entered test parameters into a downloadable clinical PDF report.

- [x] Day 18: Scanned Physical Report Upload Support
  - Backend: Implement `POST /api/lab-orders/:id/upload-scanned-report` with Cloudinary to allow clinics to upload pre-printed paper report scans.
  - Frontend: Add direct file upload tab in the technician order panel with drag-and-drop, file type validation (PDF/JPG/PNG, max 10MB), and progress bar.
  - Daily Outcome: Diagnostic labs can either enter digital parameters or upload scanned paper test reports.

- [x] Day 19: Patient Lab Reports Dashboard and Alert Dispatch
  - Backend: Configure automated email trigger to notify patient with direct download link when lab order status transitions to `Report Ready`.
  - Frontend: Build Patient Diagnostic Reports page (`UserLabReports.jsx`) with abnormal value warnings, summary chips, and single-click "Download Report" button.
  - Daily Outcome: Patients receive an alert and can view and download their verified lab report.

- [ ] Day 20: Diagnostic Module QA, Validation, and Polish
  - Backend: Write tests covering edge cases (decimal values, zero values, missing reference ranges, invalid status transitions).
  - Frontend: Add skeleton loading states, empty state screens ("No lab tests ordered"), and test responsive layout on mobile screens.
  - Daily Outcome: Module 2 is thoroughly validated and ready for production use.

---

## MODULE 3: LIVE OPD QUEUE AND TOKEN DISPLAY (DAYS 21 TO 30)

- [ ] Day 21: Queue Schema and Client WebSocket Hook
  - Backend: Create Supabase SQL tables for `queue_tokens`, `opd_counters`, and `queue_audit_logs` tracking token number, status, counter, called at, and completed at.
  - Frontend: Create custom React hook `useQueueSocket.js` to manage WebSocket client connection, channel subscription, message dispatch, and auto-reconnection.
  - Daily Outcome: Queue database schema in place and frontend ready to receive real-time socket events.

- [ ] Day 22: Token Generation Logic and Confirmation Display
  - Backend: Update appointment confirmation controller to assign daily sequential tokens (e.g. CARD-001, ORTH-002) per department upon appointment booking.
  - Frontend: Update `BookAppointmentShared.jsx` to render assigned Token Badge, estimated consultation time, and a "Track Live Queue" navigation button.
  - Daily Outcome: Every confirmed appointment receives an assigned daily OPD token displayed immediately on confirmation.

- [ ] Day 23: WebSocket Room Isolation by Hospital and Department
  - Backend: Extend WebSocket server in `server.js` to support room channels isolated by `hospitalId` and `departmentId`.
  - Frontend: Connect both doctor control panel and patient queue tracker to specific department WebSocket rooms on mount.
  - Daily Outcome: Real-time broadcast channel established specifically between clinic staff and waiting patients.

- [ ] Day 24: Doctor OPD Desk Controller and Real-Time Actions
  - Backend: Implement endpoints: `POST /api/queue/call-next`, `POST /api/queue/recall`, `POST /api/queue/hold`, and `POST /api/queue/complete` that emit WebSocket events.
  - Frontend: Build Doctor OPD Controller bar (`AdminOpdController.jsx`) with buttons: `Call Next`, `Re-Call`, `Hold`, `Complete`, updating the UI instantly without page refreshes.
  - Daily Outcome: Doctor can advance through patients with one click and broadcast the update to all screens instantly.

- [ ] Day 25: Patient Live Queue Tracker
  - Backend: Implement `GET /api/queue/live/:hospitalId` and `GET /api/queue/my-token/:appointmentId` returning active token, waiting list, and average consultation time.
  - Frontend: Build Patient Live Queue Tracker card in `UserDashboard.jsx` showing: "Currently Serving: Token 08", "Your Token: 12", "Patients Ahead: 4", and estimated wait time.
  - Daily Outcome: Patients can track real-time queue movement on their mobile phones from anywhere.

- [ ] Day 26: Fullscreen Waiting Room TV Display Page
  - Backend: Implement `GET /api/queue/display/:hospitalId` returning multi-department active tokens and waiting lists formatted for public screens.
  - Frontend: Build public TV Display page (`PublicQueueDisplay.jsx`) accessible at `/display/:hospitalId` with high-contrast typography, large token numbers, and split department columns.
  - Daily Outcome: Clinic waiting rooms can open a dedicated URL on smart TVs to display live queues.

- [ ] Day 27: Audio Chime and Visual Callout Animation
  - Backend: Include token number, counter name, and doctor room number in the WebSocket `TOKEN_CALLED` event payload.
  - Frontend: Integrate Web Audio chime tone and flashing visual animation on `PublicQueueDisplay.jsx` whenever a new token is announced.
  - Daily Outcome: Waiting room TV rings an alert chime and highlights the new token number when called.

- [ ] Day 28: Emergency Queue Override and Display Settings
  - Backend: Implement priority insertion endpoint `POST /api/queue/emergency-insert` allowing staff to inject emergency cases into the next slot.
  - Frontend: Build Emergency Insert modal for clinic staff and Display Settings modal (sound on/off toggle, custom scrolling announcement banner text).
  - Daily Outcome: Staff can handle critical walk-ins and customize waiting room display messages.

- [ ] Day 29: Daily Queue Auto-Reset Cron and Stress Testing
  - Backend: Add a midnight cron job in `cronJobs.js` to archive open tokens and reset sequence numbering. Run concurrency tests on simultaneous token calls.
  - Frontend: Test TV screen responsiveness across 1080p and 4K displays, and verify offline banner displays gracefully if internet connection drops.
  - Daily Outcome: Queue system handles network drops smoothly and automatically rolls over every midnight.

- [ ] Day 30: End-to-End System Integration, Security Audit, and Deployment
  - Backend: Review all Supabase Row Level Security (RLS) policies, verify JWT authorization middleware on all new endpoints, and deploy updated backend API.
  - Frontend: Run production Vite build, verify route access guards, test end-to-end user journey across all three modules, and deploy frontend.
  - Daily Outcome: All three modules (Digital EMR, Diagnostic Lab Reports, and Live OPD Queue) fully merged, tested, and operational in production.
