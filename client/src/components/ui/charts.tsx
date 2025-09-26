
import * as React from "react";
import { 
  LineChart as RechartsLineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  BarChart as RechartsBarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer
} from "recharts";

import { useQuery } from "@tanstack/react-query";

// Default fallback data when API data not available
const defaultLineData = [
  { name: "Jan", revenue: 0, profit: 0 },
  { name: "Feb", revenue: 0, profit: 0 },
  { name: "Mar", revenue: 0, profit: 0 },
  { name: "Apr", revenue: 0, profit: 0 },
  { name: "May", revenue: 0, profit: 0 },
  { name: "Jun", revenue: 0, profit: 0 },
  { name: "Jul", revenue: 0, profit: 0 },
];

const defaultBarData = [
  { name: "No Data", count: 0 },
];

const defaultPieData = [
  { name: "No Data", value: 1 },
];

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8", "#82ca9d"];

export function LineChart() {
  const { data: chartData } = useQuery({
    queryKey: ['/api/dashboard/charts'],
    refetchInterval: 5 * 60 * 1000,
  });

  const lineData = chartData?.revenue || defaultLineData;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsLineChart data={lineData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="revenue" stroke="#8884d8" activeDot={{ r: 8 }} />
        <Line type="monotone" dataKey="profit" stroke="#82ca9d" />
      </RechartsLineChart>
    </ResponsiveContainer>
  );
}

export function BarChart() {
  const { data: chartData } = useQuery({
    queryKey: ['/api/dashboard/charts'],
    refetchInterval: 5 * 60 * 1000,
  });

  const barData = chartData?.leads || defaultBarData;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsBarChart data={barData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="count" fill="#8884d8" />
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

export function PieChart() {
  const { data: chartData } = useQuery({
    queryKey: ['/api/dashboard/charts'],
    refetchInterval: 5 * 60 * 1000,
  });

  const pieData = chartData?.leadSources || defaultPieData;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsPieChart margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <Pie
          data={pieData}
          cx="50%"
          cy="50%"
          labelLine={false}
          outerRadius={80}
          fill="#8884d8"
          dataKey="value"
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        >
          {pieData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
      </RechartsPieChart>
    </ResponsiveContainer>
  );
}
