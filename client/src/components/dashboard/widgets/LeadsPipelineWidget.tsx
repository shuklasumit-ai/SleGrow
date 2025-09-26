import { BaseWidgetContainer, BaseWidgetProps } from "./BaseWidget";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";

interface PipelineStage {
  stage: string;
  count: number;
  value: number;
  color: string;
  currencies?: string[];
}

interface Currency {
  id: number;
  code: string;
  symbol: string;
  name: string;
}

export function LeadsPipelineWidget({ 
  widgetId, 
  config,
  className,
}: BaseWidgetProps) {
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [currencySymbol, setCurrencySymbol] = useState('');
  const [convertedValues, setConvertedValues] = useState<Record<string, number>>({});
  const [isConverting, setIsConverting] = useState(false);

  const { data: chartData, isLoading, error, refetch } = useQuery({
    queryKey: ['/api/dashboard/charts', Date.now()], // Force fresh data every time
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    staleTime: 0, // Force fresh data
    cacheTime: 0, // Don't cache at all
  });

  const { data: currencies } = useQuery({
    queryKey: ['/api/currencies'],
  });

  const pipelineData = chartData?.pipeline || [];
  const total = pipelineData.reduce((sum: number, stage: PipelineStage) => sum + stage.count, 0);

  // Currency conversion function following Lead List Report pattern
  const convertCurrency = async (currencyCode: string) => {
    if (currencyCode === selectedCurrency || !pipelineData.length) return;
    
    setIsConverting(true);
    
    try {
      // Find the currency symbol
      const currency = currencies?.find((c: Currency) => c.code === currencyCode);
      if (currency) {
        setCurrencySymbol(currency.symbol);
      }
      
      const conversions: Record<string, number> = {};
      
      // Convert each pipeline stage's value from USD (server converts to USD)
      for (const stage of pipelineData) {
        if (stage.value && stage.value > 0) {
          // Server provides values in USD, convert to selected currency
          const fromCurrency = 'USD';
          
          // Skip conversion if already USD
          if (fromCurrency === currencyCode) {
            conversions[stage.stage] = stage.value;
            continue;
          }
          
          try {
            const response = await fetch('/api/currencies/convert', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                amount: stage.value,
                fromCurrency: fromCurrency,
                toCurrency: currencyCode
              })
            });
            
            if (response.ok) {
              const result = await response.json();
              conversions[stage.stage] = result.convertedAmount;
            } else {
              conversions[stage.stage] = stage.value;
            }
          } catch (conversionError) {
            console.error(`Currency conversion error for stage ${stage.stage}:`, conversionError);
            conversions[stage.stage] = stage.value;
          }
        }
      }
      
      setConvertedValues(conversions);
      setSelectedCurrency(currencyCode);
    } catch (error) {
      console.error('Error converting currency:', error);
    } finally {
      setIsConverting(false);
    }
  };

  const formatCurrencyValue = (value: number, stage: string) => {
    // CURRENCY SANCTITY: Show proper currency symbols when available, plain numbers when not
    const convertedValue = convertedValues[stage] || value;
    if (currencySymbol) {
      return `${currencySymbol}${convertedValue.toLocaleString(undefined, { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      })}`;
    }
    return `$${convertedValue.toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    })}`;
  };

  return (
    <BaseWidgetContainer
      widgetId={widgetId}
      title="Sales Pipeline"
      description={`${total} total leads in pipeline`}
      isLoading={isLoading || isConverting}
      error={error?.message}
      onRefresh={refetch}
      className={className}
    >
      <div className="space-y-4">
        {/* Currency Selector */}
        {currencies && currencies.length > 0 && (
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">Display currency:</span>
            <select
              className="text-sm border rounded p-1 bg-background text-foreground"
              value={selectedCurrency}
              onChange={(e) => convertCurrency(e.target.value)}
              disabled={isConverting}
            >
              {currencies.map((currency: Currency) => (
                <option key={currency.id} value={currency.code}>
                  {currency.code} ({currency.symbol})
                </option>
              ))}
            </select>
          </div>
        )}

        {pipelineData.length > 0 ? (
          pipelineData.map((stage: PipelineStage, index: number) => {
            const percentage = total > 0 ? (stage.count / total) * 100 : 0;
            
            return (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{stage.stage}</span>
                  <span className="text-sm text-muted-foreground">{stage.count} leads</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="h-2 rounded-full transition-all duration-300"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: stage.color,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{percentage.toFixed(1)}%</span>
                  <span className="text-muted-foreground">
                    Value: {formatCurrencyValue(stage.value, stage.stage)}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto">
                <div className="w-6 h-6 bg-muted-foreground/20 rounded-full"></div>
              </div>
              <p className="text-sm text-muted-foreground">No pipeline data available</p>
            </div>
          </div>
        )}
      </div>
    </BaseWidgetContainer>
  );
}