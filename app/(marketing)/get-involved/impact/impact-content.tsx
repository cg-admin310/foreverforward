"use client";

import { motion } from "framer-motion";
import {
  Heart,
  Users,
  GraduationCap,
  Briefcase,
  Building2,
  Award,
  Calendar,
  Target,
  UserCheck,
  Laptop,
  Film,
  Baby,
  Crown,
  Star,
} from "lucide-react";
import { Eyebrow } from "@/components/marketing/blocks";
import type { ImpactMetric, DonationAllocation } from "@/types/database";

interface ImpactContentProps {
  metrics: ImpactMetric[];
  allocation: DonationAllocation | null;
  tierStats: {
    founding: number;
    champion: number;
    supporter: number;
    friend: number;
    total: number;
  };
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export function ImpactContent({ metrics, allocation, tierStats }: ImpactContentProps) {
  // Format metrics by type
  const getMetricsByType = (type: string) => metrics.filter(m => m.metric_type === type);
  const programMetrics = getMetricsByType("program_outcome");

  // Get icon for metric
  const getMetricIcon = (name: string) => {
    const nameLower = name.toLowerCase();
    if (nameLower.includes("graduate") || nameLower.includes("cert")) return GraduationCap;
    if (nameLower.includes("employ") || nameLower.includes("job")) return Briefcase;
    if (nameLower.includes("father") || nameLower.includes("dad")) return UserCheck;
    if (nameLower.includes("famil") || nameLower.includes("child")) return Users;
    if (nameLower.includes("event") || nameLower.includes("movie")) return Film;
    if (nameLower.includes("youth") || nameLower.includes("student")) return Baby;
    if (nameLower.includes("tech") || nameLower.includes("laptop")) return Laptop;
    if (nameLower.includes("client") || nameLower.includes("business")) return Building2;
    return Target;
  };

  // Goal stats shown until real metrics land in the DB
  const defaultStats = [
    { name: "Adults to Train", value: "500+", icon: GraduationCap, description: "Mothers, fathers, anyone: free Career Forward training in IT and the skilled trades" },
    { name: "Youth to Reach", value: "5,000+", icon: Users, description: "Robotics, AI, 3D printing, and satellite workshops" },
    { name: "Events Every Year", value: "50+", icon: Calendar, description: "Movies on the Menu, Future Tech Sessions, and community gatherings" },
    { name: "Partner Organizations", value: "25+", icon: Building2, description: "Nonprofits, churches, schools, and employers joining forces" },
  ];

  const hasRealMetrics = metrics.length > 0;

  return (
    <>
      {/* Key Impact Numbers */}
      <section className="relative py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <div className="flex justify-center">
              <Eyebrow>{hasRealMetrics ? "By the Numbers" : "Our Goals"}</Eyebrow>
            </div>
            <h2 className="mt-4 text-3xl lg:text-4xl font-bold text-[#0F1E45] mb-4">
              {hasRealMetrics ? "Impact You Can" : "Goals We Say"}{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] to-[#F2A93B]">
                {hasRealMetrics ? "Count" : "Out Loud"}
              </span>
            </h2>
            <p className="text-[var(--ff-muted)] max-w-2xl mx-auto">
              {hasRealMetrics
                ? "Real numbers from our programs across the community. Every donation, volunteer hour, and partnership moves the count."
                : "These are goals, not results yet: the numbers we're building toward, so you can hold us to them. Every donation, volunteer hour, and partnership moves the count."}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {hasRealMetrics ? (
              metrics.slice(0, 8).map((metric) => {
                const Icon = getMetricIcon(metric.metric_name);
                return (
                  <motion.div
                    key={metric.id}
                    variants={itemVariants}
                    className="bg-white ff-light rounded-3xl p-6 border border-[#D5DBEA] hover:border-[#F2A93B] hover:shadow-lg transition-all group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#FEF4E2] ff-light flex items-center justify-center mb-4 group-hover:bg-[#F2A93B] transition-colors">
                      <Icon className="h-6 w-6 text-[var(--ff-accent)] group-hover:text-white transition-colors" />
                    </div>
                    <p className="text-4xl font-bold text-[#0F1E45] mb-2">
                      {metric.metric_value.toLocaleString()}
                      {metric.metric_unit && (
                        <span className="text-lg text-[var(--ff-subtle)] font-normal ml-1">
                          {metric.metric_unit}
                        </span>
                      )}
                    </p>
                    <p className="font-semibold text-[#0F1E45] mb-1">{metric.metric_name}</p>
                    {metric.description && (
                      <p className="text-sm text-[var(--ff-subtle)]">{metric.description}</p>
                    )}
                  </motion.div>
                );
              })
            ) : (
              defaultStats.map((stat, index) => (
                <motion.div
                  key={index}
                  variants={itemVariants}
                  className="bg-white ff-light rounded-3xl p-6 border border-[#D5DBEA] hover:border-[#F2A93B] hover:shadow-lg transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#FEF4E2] ff-light flex items-center justify-center mb-4 group-hover:bg-[#F2A93B] transition-colors">
                    <stat.icon className="h-6 w-6 text-[var(--ff-accent)] group-hover:text-white transition-colors" />
                  </div>
                  <p className="text-4xl font-bold text-[#0F1E45] mb-2">{stat.value}</p>
                  <p className="font-semibold text-[#0F1E45] mb-1">
                    {stat.name}
                    <span className="ml-2 align-middle rounded-full bg-[#E8EEFB] ff-light px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--ff-secondary)]">
                      Goal
                    </span>
                  </p>
                  <p className="text-sm text-[var(--ff-subtle)]">{stat.description}</p>
                </motion.div>
              ))
            )}
          </motion.div>
        </div>
      </section>

      {/* Fund Allocation */}
      <section className="py-16 lg:py-24 bg-white ff-light">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="text-3xl lg:text-4xl font-bold text-[#0F1E45] mb-4">
                Where Your Dollar Goes
              </h2>
              <p className="text-[var(--ff-muted)] mb-8">
                No mystery math. Here&apos;s exactly where every dollar you give
                ends up: training for adults, tech for kids, and moments for the
                whole community.
              </p>

              {/* Allocation Breakdown */}
              <div className="space-y-4">
                {[
                  {
                    name: "Programs",
                    percent: allocation?.programs_percent || 70,
                    amount: allocation?.programs_amount || null,
                    color: "bg-[#2B4C9B]",
                    description: "Direct support for Career Forward, Future Tech, Tech-Ready Youth, and all learning programs",
                  },
                  {
                    name: "Operations",
                    percent: allocation?.operations_percent || 15,
                    amount: allocation?.operations_amount || null,
                    color: "bg-[#F2A93B]",
                    description: "Facilities, equipment, and program materials",
                  },
                  {
                    name: "Community Events",
                    percent: allocation?.events_percent || 10,
                    amount: allocation?.events_amount || null,
                    color: "bg-[#5B7FD1]",
                    description: "Movies on the Menu, Future Tech Sessions, and community gatherings",
                  },
                  {
                    name: "Administration",
                    percent: allocation?.admin_percent || 5,
                    amount: allocation?.admin_amount || null,
                    color: "bg-[#D98A1C]",
                    description: "Essential overhead and compliance",
                  },
                ].map((item) => (
                  <div key={item.name}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-[#0F1E45]">{item.name}</span>
                      <span className="text-[var(--ff-muted)]">
                        {item.percent}%
                        {item.amount && (
                          <span className="text-[var(--ff-subtle)] text-sm ml-2">
                            (${item.amount.toLocaleString()})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-3 bg-[#EEEEEE] rounded-full overflow-hidden mb-1">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${item.percent}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, delay: 0.2 }}
                        className={`h-full ${item.color} rounded-full`}
                      />
                    </div>
                    <p className="text-sm text-[var(--ff-subtle)]">{item.description}</p>
                  </div>
                ))}
              </div>

              {allocation && (
                <p className="mt-6 text-sm text-[var(--ff-subtle)]">
                  Based on allocation period: {new Date(allocation.period_start).toLocaleDateString()} -{" "}
                  {new Date(allocation.period_end).toLocaleDateString()}
                </p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative"
            >
              {/* Visual Pie Chart Representation */}
              <div className="relative w-full aspect-square max-w-md mx-auto">
                {/* Donut Chart */}
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  {/* Programs - 70% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    fill="none"
                    stroke="#2B4C9B"
                    strokeWidth="20"
                    strokeDasharray={`${(allocation?.programs_percent || 70) * 2.2} 220`}
                    strokeDashoffset="0"
                    className="transition-all duration-1000"
                  />
                  {/* Operations - 15% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    fill="none"
                    stroke="#F2A93B"
                    strokeWidth="20"
                    strokeDasharray={`${(allocation?.operations_percent || 15) * 2.2} 220`}
                    strokeDashoffset={`${-((allocation?.programs_percent || 70) * 2.2)}`}
                    className="transition-all duration-1000"
                  />
                  {/* Events - 10% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    fill="none"
                    stroke="#5B7FD1"
                    strokeWidth="20"
                    strokeDasharray={`${(allocation?.events_percent || 10) * 2.2} 220`}
                    strokeDashoffset={`${-(((allocation?.programs_percent || 70) + (allocation?.operations_percent || 15)) * 2.2)}`}
                    className="transition-all duration-1000"
                  />
                  {/* Admin - 5% */}
                  <circle
                    cx="50"
                    cy="50"
                    r="35"
                    fill="none"
                    stroke="#D98A1C"
                    strokeWidth="20"
                    strokeDasharray={`${(allocation?.admin_percent || 5) * 2.2} 220`}
                    strokeDashoffset={`${-(((allocation?.programs_percent || 70) + (allocation?.operations_percent || 15) + (allocation?.events_percent || 10)) * 2.2)}`}
                    className="transition-all duration-1000"
                  />
                </svg>

                {/* Center Content */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <p className="text-5xl font-bold text-[#0F1E45]">
                      {allocation?.programs_percent || 70}%
                    </p>
                    <p className="text-[var(--ff-muted)]">to Programs</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Donor Community */}
      <section className="py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl lg:text-4xl font-bold text-[#0F1E45] mb-4">
              Our Donor Community
            </h2>
            <p className="text-[var(--ff-muted)] max-w-2xl mx-auto">
              These are the people and organizations who put their money where
              the mission is. We don&apos;t take a single one for granted.
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {[
              {
                tier: "Founding Partners",
                count: tierStats.founding,
                icon: Crown,
                color: "bg-gradient-to-br from-[#F2A93B] to-[#D98A1C]",
                textColor: "text-white",
                description: "$10,000+/year",
              },
              {
                tier: "Champions",
                count: tierStats.champion,
                icon: Award,
                color: "bg-gradient-to-br from-[#2B4C9B] to-[#1F3A7A]",
                textColor: "text-white",
                description: "$2,500+/year",
              },
              {
                tier: "Supporters",
                count: tierStats.supporter,
                icon: Star,
                color: "bg-gradient-to-br from-[#1B2D5C] to-[#0F1E45]",
                textColor: "text-white",
                description: "$500+/year",
              },
              {
                tier: "Friends",
                count: tierStats.friend,
                icon: Heart,
                color: "bg-white ff-light border-2 border-[#D5DBEA]",
                textColor: "text-[#0F1E45]",
                description: "All Contributors",
              },
            ].map((tier, index) => (
              <motion.div
                key={tier.tier}
                variants={itemVariants}
                className={`rounded-3xl p-6 ${tier.color} hover:shadow-xl transition-all`}
              >
                <tier.icon className={`h-10 w-10 ${tier.textColor} mb-4 ${tier.tier === "Friends" ? "text-[var(--ff-accent)]" : ""}`} />
                <p className={`text-4xl font-bold ${tier.textColor} mb-1`}>
                  {tier.count > 0 ? tier.count : "-"}
                </p>
                <p className={`font-semibold ${tier.textColor} mb-1`}>{tier.tier}</p>
                <p className={`text-sm ${tier.textColor} opacity-70`}>{tier.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Program Outcomes */}
      {programMetrics.length > 0 && (
        <section className="py-16 lg:py-24 bg-white ff-light">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl lg:text-4xl font-bold text-[#0F1E45] mb-4">
                Program Outcomes
              </h2>
              <p className="text-[var(--ff-muted)] max-w-2xl mx-auto">
                We count what matters: careers started, certifications earned,
                kids building, and neighbors showing up for each other.
              </p>
            </motion.div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {programMetrics.map((metric) => {
                const Icon = getMetricIcon(metric.metric_name);
                return (
                  <motion.div
                    key={metric.id}
                    variants={itemVariants}
                    className="bg-[#F5F7FC] ff-light rounded-3xl p-6 border border-[#D5DBEA]"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-xl bg-[#E8EEFB] ff-light flex items-center justify-center shrink-0">
                        <Icon className="h-7 w-7 text-[var(--ff-secondary)]" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-[#0F1E45]">
                          {metric.metric_value.toLocaleString()}
                          {metric.metric_unit && <span className="text-lg text-[var(--ff-subtle)]"> {metric.metric_unit}</span>}
                        </p>
                        <p className="font-semibold text-[#0F1E45]">{metric.metric_name}</p>
                        {metric.description && (
                          <p className="text-sm text-[var(--ff-subtle)] mt-1">{metric.description}</p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>
      )}
    </>
  );
}
