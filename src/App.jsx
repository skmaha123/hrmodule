import { useState } from "react";
import { Shell } from "./components/Shell";
import { Home } from "./components/Home";
import { RecruitmentModule } from "./components/modules/RecruitmentModule";
import { PerformanceModule } from "./components/modules/PerformanceModule";
import { AttritionModule } from "./components/modules/AttritionModule";
import { CompensationModule } from "./components/modules/CompensationModule";
import { LearningModule } from "./components/modules/LearningModule";
import { WorkforceModule } from "./components/modules/WorkforceModule";

export default function App() {
  const [page, setPage] = useState("home");

  return (
    <Shell current={page} onNavigate={setPage}>
      {page === "home" && <Home onNavigate={setPage} />}
      {page === "recruitment" && <RecruitmentModule />}
      {page === "performance" && <PerformanceModule />}
      {page === "attrition" && <AttritionModule />}
      {page === "compensation" && <CompensationModule />}
      {page === "learning" && <LearningModule />}
      {page === "workforce" && <WorkforceModule />}
    </Shell>
  );
}
