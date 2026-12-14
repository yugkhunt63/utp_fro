"use client";

import { useState } from "react";
import {
  Banknote,
  CheckCircle2,
  ClipboardList,
  Clock,
  Contrast,
  CreditCard,
  Palette,
  Printer,
  Search,
  Settings,
  XCircle,
} from "lucide-react";
import { AppHeader } from "./AppHeader";
import { Button } from "./Button";
import { Card } from "./Card";
import { CmykStrip } from "./CmykStrip";
import { StatusBadge } from "./StatusBadge";
import { StepBar, type CustomerStepKey } from "./StepBar";
import { StickyCheckoutBar } from "./StickyCheckoutBar";
import { CopiesStepper, TapOptionGroup } from "./TapOptionGroup";
import { TextField } from "./TextField";
import { TicketToken } from "./TicketToken";
import { UploadDropzone } from "./UploadDropzone";
import styles from "./DesignPreview.module.css";

const SAMPLE_STEPS: CustomerStepKey[] = [
  "upload",
  "customize",
  "pay",
  "token",
];

export function DesignPreview() {
  const [customerStep, setCustomerStep] =
    useState<CustomerStepKey>("customize");
  const [previewFile, setPreviewFile] = useState<{
    name: string;
    size: number;
  }>({
    name: "lecture-notes-final.pdf",
    size: 2_480_120,
  });
  const [colorMode, setColorMode] = useState<"bw" | "color">("color");
  const [paperSize, setPaperSize] = useState<"A4" | "A3">("A4");
  const [sides, setSides] = useState<"single" | "double">("double");
  const [copies, setCopies] = useState(2);
  const [payMethod, setPayMethod] = useState<"online" | "cash">("online");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "queued" | "printed">(
    "all"
  );
  const [sampleError, setSampleError] = useState<string | undefined>(
    "Enter a valid email address."
  );

  const previewUnitPrice = colorMode === "color" ? 5 : 2;
  const previewSizeMultiplier = paperSize === "A3" ? 2 : 1;
  const previewTotal = `₹ ${(
    previewUnitPrice *
    previewSizeMultiplier *
    copies *
    4
  ).toFixed(2)}`;

  const sampleOrders = [
    {
      token: "#014",
      customer: "Guest",
      spec: "4 pages · Colour · A4",
      status: "queued" as const,
      statusLabel: "Queued",
      paymentLabel: "Paid",
      paymentVariant: "success" as const,
    },
    {
      token: "#013",
      customer: "Asha K.",
      spec: "12 pages · B&W · A4",
      status: "printed" as const,
      statusLabel: "Printed",
      paymentLabel: "Cash pending",
      paymentVariant: "warning" as const,
    },
  ].filter((row) => {
    const matchesSearch =
      !searchTerm.trim() ||
      row.token.toLowerCase().includes(searchTerm.trim().toLowerCase());
    const matchesStatus =
      statusFilter === "all" || row.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const advanceCustomerStep = () => {
    const idx = SAMPLE_STEPS.indexOf(customerStep);
    const nextIdx = (idx + 1) % SAMPLE_STEPS.length;
    setCustomerStep(SAMPLE_STEPS[nextIdx]);
  };

  return (
    <>
      <AppHeader shopName="Theme & Component Preview" wide />
      <main className="utp-main utp-main--wide">
        <div className={styles.page}>
          <div className={styles.intro}>
            <h1 className={styles.pageTitle}>
              UTP Design System &amp; Shared Components Preview
            </h1>
            <p className={styles.lead}>
              Print-shop counter aesthetic: Ink Navy (#14213D), Primary Blue
              (#1D4ED8), White cards on Light Grey (#F3F4F6), CMYK brand strip
              only, Plus Jakarta Sans, and lucide-react icons.
            </p>
          </div>

          {/* 1. Palette & Typography */}
          <Card as="section" aria-labelledby="palette-heading">
            <h2 id="palette-heading" className={styles.sectionTitle}>
              1. Theme Colours &amp; Typography (Plus Jakarta Sans)
            </h2>
            <div className={styles.stack}>
              <div className={styles.swatches}>
                <div className={styles.swatchCard}>
                  <div
                    className={styles.swatchBlock}
                    style={{ backgroundColor: "#14213D" }}
                  />
                  <p className={styles.swatchLabel}>Ink Navy</p>
                  <p className={styles.swatchHex}>#14213D · Headings &amp; Text</p>
                </div>
                <div className={styles.swatchCard}>
                  <div
                    className={styles.swatchBlock}
                    style={{ backgroundColor: "#1D4ED8" }}
                  />
                  <p className={styles.swatchLabel}>Primary Blue</p>
                  <p className={styles.swatchHex}>#1D4ED8 · Main Buttons</p>
                </div>
                <div className={styles.swatchCard}>
                  <div
                    className={styles.swatchBlock}
                    style={{ backgroundColor: "#F3F4F6" }}
                  />
                  <p className={styles.swatchLabel}>Counter Grey</p>
                  <p className={styles.swatchHex}>#F3F4F6 · Page Background</p>
                </div>
                <div className={styles.swatchCard}>
                  <div
                    className={styles.swatchBlock}
                    style={{ backgroundColor: "#FFFFFF" }}
                  />
                  <p className={styles.swatchLabel}>Paper White</p>
                  <p className={styles.swatchHex}>#FFFFFF · Card Surface</p>
                </div>
              </div>

              <div>
                <p className={styles.swatchLabel} style={{ marginBottom: 8 }}>
                  Thin CMYK Brand Strip (Cyan, Magenta, Yellow, Ink Black)
                </p>
                <CmykStrip />
              </div>
            </div>
          </Card>

          {/* 2. Core Controls & Status Badges */}
          <Card as="section" aria-labelledby="controls-heading">
            <h2 id="controls-heading" className={styles.sectionTitle}>
              2. Buttons, Inputs &amp; Status Badges (Colour + Text + Icon)
            </h2>
            <div className={styles.stack}>
              <div className={styles.rowWrap}>
                <Button variant="primary">
                  <Printer size={17} aria-hidden="true" />
                  <span>Primary Action</span>
                </Button>
                <Button variant="secondary">Secondary Action</Button>
                <Button variant="primary" loading>
                  Sending…
                </Button>
                <Button variant="primary" disabled>
                  Disabled
                </Button>
              </div>

              <div className={styles.rowWrap}>
                <StatusBadge variant="neutral" label="Queued" icon={Clock} />
                <StatusBadge variant="info" label="Printing" icon={Printer} />
                <StatusBadge
                  variant="success"
                  label="Printed"
                  icon={CheckCircle2}
                />
                <StatusBadge
                  variant="warning"
                  label="Cash pending"
                  icon={Banknote}
                />
                <StatusBadge
                  variant="success"
                  label="Paid"
                  icon={CheckCircle2}
                />
                <StatusBadge variant="danger" label="Failed" icon={XCircle} />
              </div>

              <div style={{ maxWidth: "24rem" }}>
                <TextField
                  label="Shopkeeper email"
                  type="email"
                  value="owner@printcounter.example"
                  error={sampleError}
                  onChange={() => setSampleError(undefined)}
                />
              </div>
            </div>
          </Card>

          {/* 3. Customer Side (Phone-First Preview) */}
          <Card as="section" aria-labelledby="customer-preview-heading">
            <h2 id="customer-preview-heading" className={styles.sectionTitle}>
              3. Customer Side (Phone-First) — One Task Per Screen
            </h2>

            <div className={styles.stack}>
              <div className={styles.stepSwitchRow}>
                {SAMPLE_STEPS.map((step) => (
                  <Button
                    key={step}
                    variant={customerStep === step ? "primary" : "secondary"}
                    onClick={() => setCustomerStep(step)}
                  >
                    Preview: {step}
                  </Button>
                ))}
              </div>

              <div className={styles.phoneFrame}>
                <AppHeader shopName="Counter Preview" />
                <div className={styles.phoneBody}>
                  <StepBar currentStep={customerStep} />

                  {customerStep === "upload" && (
                    <Card>
                      <div className={styles.stack}>
                        <UploadDropzone
                          selectedFile={previewFile}
                          onFileSelected={(file) =>
                            setPreviewFile({ name: file.name, size: file.size })
                          }
                        />
                        <TextField
                          label="Your name (optional)"
                          placeholder="Leave blank for Guest"
                        />
                      </div>
                    </Card>
                  )}

                  {customerStep === "customize" && (
                    <Card>
                      <div className={styles.stack}>
                        <TapOptionGroup
                          label="Colour"
                          value={colorMode}
                          onChange={setColorMode}
                          options={[
                            {
                              value: "bw",
                              label: "Black & white",
                              icon: Contrast,
                            },
                            { value: "color", label: "Colour", icon: Palette },
                          ]}
                        />

                        <TapOptionGroup
                          label="Paper size"
                          value={paperSize}
                          onChange={setPaperSize}
                          options={[
                            { value: "A4", label: "A4" },
                            { value: "A3", label: "A3" },
                          ]}
                        />

                        <TapOptionGroup
                          label="Sides"
                          value={sides}
                          onChange={setSides}
                          options={[
                            { value: "single", label: "Single-sided" },
                            { value: "double", label: "Double-sided" },
                          ]}
                        />

                        <CopiesStepper value={copies} onChange={setCopies} />
                      </div>
                    </Card>
                  )}

                  {customerStep === "pay" && (
                    <Card>
                      <div className={styles.stack}>
                        <button
                          type="button"
                          aria-pressed={payMethod === "online"}
                          onClick={() => setPayMethod("online")}
                          className={[
                            styles.payOption,
                            payMethod === "online"
                              ? styles.payOptionSelected
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <CreditCard size={20} aria-hidden="true" />
                          <span>Online payment</span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={payMethod === "cash"}
                          onClick={() => setPayMethod("cash")}
                          className={[
                            styles.payOption,
                            payMethod === "cash"
                              ? styles.payOptionSelected
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <Banknote size={20} aria-hidden="true" />
                          <span>Cash at pickup</span>
                        </button>
                      </div>
                    </Card>
                  )}

                  {customerStep === "token" && (
                    <div className={styles.stack}>
                      <TicketToken
                        shopName="Counter Preview"
                        token="#014"
                        pickupCode="4829"
                      />
                      <Card>
                        <div className={styles.rowWrap}>
                          <StatusBadge
                            variant="success"
                            label="Printed"
                            icon={CheckCircle2}
                          />
                          <StatusBadge
                            variant="warning"
                            label="Cash pending"
                            icon={Banknote}
                          />
                        </div>
                      </Card>
                    </div>
                  )}
                </div>

                {customerStep !== "token" && (
                  <StickyCheckoutBar
                    priceLabel={
                      customerStep === "upload" ? "Step 1 of 4" : "Total"
                    }
                    priceDisplay={
                      customerStep === "upload" ? "Ready" : previewTotal
                    }
                    actionLabel={
                      customerStep === "pay" ? "Confirm order" : "Continue"
                    }
                    onAction={advanceCustomerStep}
                  />
                )}
              </div>
            </div>
          </Card>

          {/* 4. Shopkeeper Side Preview */}
          <Card as="section" aria-labelledby="shopkeeper-preview-heading">
            <h2 id="shopkeeper-preview-heading" className={styles.sectionTitle}>
              4. Shopkeeper Side — Sidebar on Desktop, Simple Menu on Phones
            </h2>
            <div className={styles.shopShellPreview}>
              <CmykStrip />
              <div className={styles.shopLayout}>
                <div className={styles.previewSidebar}>
                  <span
                    className={[styles.sideNavBtn, styles.sideNavBtnActive].join(
                      " "
                    )}
                  >
                    <ClipboardList size={17} aria-hidden="true" />
                    <span>Orders</span>
                  </span>
                  <span className={styles.sideNavBtn}>
                    <Settings size={17} aria-hidden="true" />
                    <span>Settings</span>
                  </span>
                </div>

                <div className={styles.shopMain}>
                  <div className={styles.filterRow}>
                    <div className={styles.searchWrap}>
                      <TextField
                        label="Search token"
                        placeholder="e.g. #014"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                      />
                    </div>
                    <Button
                      variant={
                        statusFilter === "all" ? "primary" : "secondary"
                      }
                      onClick={() => setStatusFilter("all")}
                    >
                      <Search size={15} aria-hidden="true" />
                      <span>All</span>
                    </Button>
                    <Button
                      variant={
                        statusFilter === "queued" ? "primary" : "secondary"
                      }
                      onClick={() => setStatusFilter("queued")}
                    >
                      Queued
                    </Button>
                    <Button
                      variant={
                        statusFilter === "printed" ? "primary" : "secondary"
                      }
                      onClick={() => setStatusFilter("printed")}
                    >
                      Printed
                    </Button>
                  </div>

                  <div className={styles.tableScroll}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Token</th>
                          <th>Customer</th>
                          <th>Print details</th>
                          <th>Order status</th>
                          <th>Payment</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sampleOrders.map((row) => (
                          <tr key={row.token}>
                            <td className={styles.tokenCell}>{row.token}</td>
                            <td>{row.customer}</td>
                            <td>{row.spec}</td>
                            <td>
                              <StatusBadge
                                variant={
                                  row.status === "printed"
                                    ? "success"
                                    : "neutral"
                                }
                                label={row.statusLabel}
                                icon={
                                  row.status === "printed"
                                    ? CheckCircle2
                                    : Clock
                                }
                              />
                            </td>
                            <td>
                              <StatusBadge
                                variant={row.paymentVariant}
                                label={row.paymentLabel}
                                icon={
                                  row.paymentVariant === "success"
                                    ? CheckCircle2
                                    : Banknote
                                }
                              />
                            </td>
                            <td>
                              <Button variant="primary">
                                <Printer size={16} aria-hidden="true" />
                                <span>
                                  {row.status === "queued"
                                    ? "Print"
                                    : "Collected"}
                                </span>
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
