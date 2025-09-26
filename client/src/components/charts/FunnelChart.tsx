import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell, LabelList } from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingDown } from "lucide-react";

interface FunnelData {
  stage_name: string;
  lead_count: number;
  total_deal_value: number;
  currency_code: string;
  currency_symbol: string;
  sort_order: number;
}

interface Currency {
  code: string;
  symbol: string;
  name: string;
}

interface FunnelChartProps {
  data: FunnelData[];
  currencies: Currency[];
  selectedCurrency: string;
  onCurrencyChange: (currency: string) => void;
  isLoading?: boolean;
}

const formatCurrency = (value: number, symbol: string) => {
  if (value === 0) return '0';
  if (value >= 1000000) {
    return `${symbol}${(value / 1000000).toFixed(1)}M`;
  } else if (value >= 1000) {
    return `${symbol}${(value / 1000).toFixed(1)}K`;
  }
  return `${symbol}${value.toLocaleString()}`;
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white dark:bg-gray-800 p-3 border rounded-lg shadow-lg">
        <p className="font-medium">{`Stage: ${label}`}</p>
        <p className="text-blue-600 dark:text-blue-400">
          {`Leads: ${data.lead_count}`}
        </p>
        <p className="text-green-600 dark:text-green-400">
          {`Deal Value: ${formatCurrency(data.total_deal_value, data.currency_symbol)}`}
        </p>
      </div>
    );
  }
  return null;
};

const CustomLabel = (props: any) => {
  const { x, y, width, height, value, payload, index } = props;
  
  // Get lead count from the payload or value
  const leadCount = payload?.lead_count || payload?.leads || value || 0;
  if (!leadCount || leadCount === 0) return null;
  
  return (
    <text 
      x={x + width / 2} 
      y={y - 10} 
      fill="#374151" 
      textAnchor="middle" 
      fontSize="14"
      fontWeight="600"
    >
      ({leadCount})
    </text>
  );
};

export function FunnelChart({ data, currencies, selectedCurrency, onCurrencyChange, isLoading }: FunnelChartProps) {
  // Remove debug logging - issue identified
  
  if (isLoading) {
    return (
      <div className="h-80 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          <TrendingDown className="h-12 w-12 mx-auto mb-4 opacity-20" />
          <p>No pipeline data available</p>
        </div>
      </div>
    );
  }

  // Sort data by stage order and format for chart
  const chartData = data
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(item => ({
      name: item.stage_name,
      leads: Number(item.lead_count) || 0,
      dealValue: Number(item.total_deal_value) || 0,
      currency_symbol: item.currency_symbol, // This will be the converted currency symbol
      lead_count: Number(item.lead_count) || 0,
      total_deal_value: Number(item.total_deal_value) || 0
    }));

  // Chart data is now properly converted with currency

  return (
    <div className="space-y-4">
      {/* Currency Selector */}
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium text-muted-foreground">Currency:</label>
        <Select value={selectedCurrency} onValueChange={onCurrencyChange}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {currencies.map((currency) => (
              <SelectItem key={currency.code} value={currency.code}>
                {currency.code} ({currency.symbol})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Funnel Chart */}
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{
              top: 30,
              right: 30,
              left: 60,
              bottom: 80,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis 
              dataKey="name" 
              tick={{ fontSize: 12 }}
              angle={-45}
              textAnchor="end"
              height={80}
            />
            <YAxis 
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => {
                const symbol = data.find(d => d.total_deal_value > 0)?.currency_symbol || data[0]?.currency_symbol || '$';
                return formatCurrency(value, symbol);
              }}
              label={{ 
                value: `Deal Value (${selectedCurrency})`, 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle' }
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="dealValue" 
              fill="#10b981" 
              name={`Total Deal Value (${selectedCurrency})`}
              radius={[4, 4, 0, 0]}
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.dealValue > 0 ? "#10b981" : "#e5e7eb"} 
                />
              ))}
              <LabelList 
                dataKey="leads"
                position="top"
                content={CustomLabel}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      {/* Legend explaining the chart */}
      <div className="text-xs text-muted-foreground text-center mt-2">
        <p>Deal values are shown as bars with lead counts in brackets above each bar</p>
      </div>
    </div>
  );
}