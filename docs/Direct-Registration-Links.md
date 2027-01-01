# InvoiceDotCom (IDC) — Direct Business Registration Links

All direct registration links pre-select the business category and let new users register, configure their business details, and pick a subscription plan in one step.

> **Duplicate Protection:** If an email, mobile number, Google account, or business name is already registered, the user is automatically redirected to `/login` with their identifier pre-filled.

---

## 1. Category-Specific Direct Registration Links

| Business Category | Production URL (`idc.saveragraphics.com`) | Local URL (`localhost:3000`) |
| --- | --- | --- |
| **Restaurant, Cafe & Cloud Kitchen (POS & KDS)** | https://idc.saveragraphics.com/restro-pos/register | http://localhost:3000/restro-pos/register |
| **Real Estate & Property OS** | https://idc.saveragraphics.com/register/realestate | http://localhost:3000/register/realestate |
| **Retail & Supermarket Billing** | https://idc.saveragraphics.com/register/retail | http://localhost:3000/register/retail |
| **Wholesale & Distribution** | https://idc.saveragraphics.com/register/wholesale | http://localhost:3000/register/wholesale |
| **Pharmacy & Medical Stores** | https://idc.saveragraphics.com/register/pharmacy | http://localhost:3000/register/pharmacy |
| **Services, Agencies & Freelancers** | https://idc.saveragraphics.com/register/services | http://localhost:3000/register/services |
| **Healthcare & Clinics** | https://idc.saveragraphics.com/register/healthcare | http://localhost:3000/register/healthcare |
| **Logistics & Transport** | https://idc.saveragraphics.com/register/logistics | http://localhost:3000/register/logistics |
| **Education, Schools & Coaching** | https://idc.saveragraphics.com/register/education | http://localhost:3000/register/education |

### Supported URL Aliases
- `/register/restaurant` → redirects to `/restro-pos/register`
- `/register/real_estate` or `/register/real-estate` → loads **Real Estate & Property OS**
- `/register/freelance` → loads **Services, Agencies & Freelancers**
- `/register/school` → loads **Education, Schools & Coaching**

---

## 2. General Account & Admin Links

| Purpose | Production URL | Local URL |
| --- | --- | --- |
| **General Sign Up (All Categories)** | https://idc.saveragraphics.com/signup | http://localhost:3000/signup |
| **Login** | https://idc.saveragraphics.com/login | http://localhost:3000/login |
| **Workspace Onboarding** | https://idc.saveragraphics.com/onboarding | http://localhost:3000/onboarding |
| **Super Admin Portal** | https://idc.saveragraphics.com/super-admin | http://localhost:3000/super-admin |

---

## Source Files
- Restaurant POS Direct Registration: `app/restro-pos/register/page.tsx` & `app/api/restro-pos/register/route.ts`
- All Verticals Direct Registration: `app/register/[vertical]/page.tsx`, `app/api/register/[vertical]/route.ts`, & `lib/vertical-register-config.ts`
