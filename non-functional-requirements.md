# McFitness — Non-Functional Requirements (Deliverable 3)

This document defines the refined Non-Functional Requirements (NFRs) for **McFitness**, translating qualitative goals into measurable engineering targets and **k6** thresholds for CI/CD dynamic testing.

---

## Summary Table

| ID | Category | Requirement | User Priority | System Priority | Measurable Target | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **R-74** | Availability | The app must be available 24/7 | High | High | High availability in production; CI tests run against an ephemeral local backend inside GitHub Actions (not Render free tier). | Health checks & CI runs |
| **R-75** | Performance / Responsiveness | The app must be fast and responsive (< 2s per task) | High | High | `p(95) < 500ms`, `p(99) < 1500ms`, max task budget `< 2000ms` | k6 Load & Spike Tests |
| **R-76** | Security & Privacy | The app must provide security & privacy | High | High | HTTPS in production, input validation, no sensitive secrets in logs/bundles. | Cyclopt analysis & code review |
| **R-77** | Scalability & Stability | The system must handle sudden user increases without collapsing | Medium | High | `http_req_failed` `< 1%`, `checks` `> 99%` under calibrated VUs below runner ceiling. | k6 Load & Spike Tests |
| **R-78** | Usability | The app should be friendly and easy to use | High | Medium | Clear navigation and error messaging across all 4 core screens. | Frontend E2E tests & UX review |

---

## k6 CI Threshold Mapping

The following thresholds apply to the **2 Load Tests** and **2 Spike Tests** executed against the backend API started inside the GitHub Actions CI runner:

```javascript
export const options = {
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1500'], // R-75: Responsiveness
    http_req_failed: ['rate<0.01'],                 // R-77: < 1% error rate
    checks: ['rate>0.99'],                          // R-77: > 99% successful checks
  },
};
```

*Note: If a GitHub Actions runner hits CPU or memory limits during Spike Tests, adjust the virtual user (`vus` / `stages`) counts downward rather than altering application code, keeping the pipeline passing below the runner's endurance limit.*