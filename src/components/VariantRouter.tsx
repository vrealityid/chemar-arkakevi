"use client";

import { useEffect, useState } from "react";
import { getClientVariant, type AppVariant } from "@/lib/variant";
import { ChemistryARApp } from "@/components/ChemistryARApp";
import { WorksheetApp } from "@/components/WorksheetApp";

export function VariantRouter({ initialVariant }: { initialVariant: AppVariant }) {
  const [variant, setVariant] = useState<AppVariant>(initialVariant);

  useEffect(() => {
    setVariant(getClientVariant());
  }, []);

  if (variant === "worksheet") {
    return <WorksheetApp />;
  }
  return <ChemistryARApp />;
}
