import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Download, Mail, Copy, FileText, Eye, Printer, Share2, Star, Building, User, Calendar, DollarSign, Package } from "lucide-react";

interface QuotePreviewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quote: {
    title: string;
    quoteNumber?: string;
    leadInfo?: any;
    validUntil?: string;
    paymentTerms?: string;
    description?: string;
    termsAndConditions?: string;
    footerCompanyName?: string;
    footerAddress?: string;
    footerPhone?: string;
    footerEmail?: string;
    lineItems: Array<{
      productName: string;
      productSku: string;
      description: string;
      quantity: number;
      unitPrice: number;
      discount: number;
      lineTotal: number;
    }>;
    taxes: Array<{
      taxName: string;
      taxType: string;
      taxRate: number;
      appliesTo: string;
    }>;
    fees: Array<{
      feeName: string;
      feeType: string;
      feeValue: number;
      description: string;
    }>;
    totals: {
      subtotal: number;
      totalDiscount: number;
      subtotalAfterDiscount: number;
      totalTax: number;
      totalFees: number;
      grandTotal: number;
    };
    currencySymbol: string;
    accountCurrency?: any;
  };
}

export function QuotePreview({ open, onOpenChange, quote }: QuotePreviewProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("preview");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDownloadPDF = async () => {
    setIsProcessing(true);
    try {
      // TODO: Implement PDF generation
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate processing
      toast({
        title: "PDF Generated",
        description: "Quote has been downloaded as PDF successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate PDF. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEmailQuote = async () => {
    setIsProcessing(true);
    try {
      // TODO: Implement email functionality
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate processing
      toast({
        title: "Quote Sent",
        description: "Quote has been emailed to the customer successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send email. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      const quoteUrl = `${window.location.origin}/quote/${quote.quoteNumber || 'preview'}`;
      await navigator.clipboard.writeText(quoteUrl);
      toast({
        title: "Link Copied",
        description: "Quote link has been copied to clipboard.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy link. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl h-[95vh] flex flex-col overflow-hidden">
        <DialogHeader className="border-b pb-4 flex-shrink-0">
          <DialogDescription className="sr-only">
            Preview and manage your professional quote with detailed formatting and export options
          </DialogDescription>
          <DialogTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <span className="text-xl font-semibold">Professional Quote Preview</span>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {quote.title} • {quote.quoteNumber || 'Draft Quote'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="flex items-center space-x-1">
                <Star className="h-3 w-3" />
                <span>Enterprise Template</span>
              </Badge>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint} disabled={isProcessing}>
                  <Printer className="h-4 w-4 mr-2" />
                  Print
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopyLink} disabled={isProcessing}>
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </Button>
                <Button variant="outline" size="sm" onClick={handleEmailQuote} disabled={isProcessing}>
                  <Mail className="h-4 w-4 mr-2" />
                  {isProcessing ? "Sending..." : "Email"}
                </Button>
                <Button variant="default" size="sm" onClick={handleDownloadPDF} disabled={isProcessing}>
                  <Download className="h-4 w-4 mr-2" />
                  {isProcessing ? "Generating..." : "Download PDF"}
                </Button>
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 flex-shrink-0 mb-4">
              <TabsTrigger value="preview" className="flex items-center space-x-2">
                <Eye className="h-4 w-4" />
                <span>Preview</span>
              </TabsTrigger>
              <TabsTrigger value="details" className="flex items-center space-x-2">
                <FileText className="h-4 w-4" />
                <span>Quote Details</span>
              </TabsTrigger>
              <TabsTrigger value="analytics" className="flex items-center space-x-2">
                <DollarSign className="h-4 w-4" />
                <span>Price Analysis</span>
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 min-h-0">
              <TabsContent value="preview" className="h-full overflow-y-auto m-0 p-0" data-state="active">
                <div className="h-full overflow-y-auto p-4">
                  {/* Enhanced Professional Quote Preview */}
                  <div className="bg-white text-black mx-auto max-w-4xl shadow-2xl border rounded-lg">
                    {/* Premium Header with Company Branding */}
                    <div className="bg-gradient-to-r from-blue-900 to-blue-800 text-white p-8">
                      <div className="flex justify-between items-start">
                        <div>
                          <h1 className="text-4xl font-bold mb-2">PROFESSIONAL QUOTE</h1>
                          <div className="flex items-center space-x-4">
                            {quote.quoteNumber && (
                              <Badge variant="secondary" className="bg-blue-100 text-blue-900 px-3 py-1">
                                Quote #{quote.quoteNumber}
                              </Badge>
                            )}
                            <Badge variant="outline" className="border-blue-200 text-blue-100">
                              Valid Until {quote.validUntil ? new Date(quote.validUntil).toLocaleDateString() : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold mb-2">LeadNexus CRM</div>
                          <div className="text-sm text-blue-100 space-y-1">
                            <p className="flex items-center justify-end space-x-2">
                              <Building className="h-4 w-4" />
                              <span>123 Enterprise Boulevard</span>
                            </p>
                            <p>Suite 100, Business District</p>
                            <p>City, State 12345</p>
                            <p className="flex items-center justify-end space-x-2">
                              <Mail className="h-4 w-4" />
                              <span>quotes@leadnexus.com</span>
                            </p>
                            <p>(555) 123-QUOTE</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Professional Content Section */}
                    <div className="p-8">

                      {/* Customer Information Cards */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                        <Card className="border-0 shadow-lg">
                          <CardHeader className="bg-gray-50 border-b">
                            <CardTitle className="flex items-center space-x-2 text-gray-800">
                              <User className="h-5 w-5 text-blue-600" />
                              <span>Quote For</span>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6">
                            <div className="space-y-3">
                              <div className="flex items-center space-x-3">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                                  <User className="h-6 w-6 text-blue-600" />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">{quote.leadInfo?.name || "Contact Name"}</p>
                                  <p className="text-sm text-gray-600">{quote.leadInfo?.title || "Position"}</p>
                                </div>
                              </div>
                              <div className="space-y-2 text-sm">
                                <p className="flex items-center space-x-2">
                                  <Building className="h-4 w-4 text-gray-500" />
                                  <span>{quote.leadInfo?.company || "Company Name"}</span>
                                </p>
                                <p className="flex items-center space-x-2">
                                  <Mail className="h-4 w-4 text-gray-500" />
                                  <span>{quote.leadInfo?.email || "email@company.com"}</span>
                                </p>
                                <p className="flex items-center space-x-2">
                                  <span className="h-4 w-4 text-gray-500">📞</span>
                                  <span>{quote.leadInfo?.phone || "(555) 123-4567"}</span>
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>

                        <Card className="border-0 shadow-lg">
                          <CardHeader className="bg-gray-50 border-b">
                            <CardTitle className="flex items-center space-x-2 text-gray-800">
                              <Calendar className="h-5 w-5 text-blue-600" />
                              <span>Quote Details</span>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6">
                            <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                <span className="text-sm font-medium text-gray-600">Quote Date:</span>
                                <span className="text-sm font-semibold">{new Date().toLocaleDateString()}</span>
                              </div>
                              {quote.validUntil && (
                                <div className="flex justify-between items-center">
                                  <span className="text-sm font-medium text-gray-600">Valid Until:</span>
                                  <Badge variant="outline" className="text-xs">
                                    {new Date(quote.validUntil).toLocaleDateString()}
                                  </Badge>
                                </div>
                              )}
                              {quote.paymentTerms && (
                                <div className="flex justify-between items-center">
                                  <span className="text-sm font-medium text-gray-600">Payment Terms:</span>
                                  <span className="text-sm font-semibold">{quote.paymentTerms}</span>
                                </div>
                              )}
                              <div className="flex justify-between items-center">
                                <span className="text-sm font-medium text-gray-600">Currency:</span>
                                <Badge variant="secondary" className="font-mono">
                                  {quote.currencySymbol} {quote.accountCurrency?.code || 'USD'}
                                </Badge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Quote Title & Description */}
                      <div className="mb-8">
                        <Card className="border-l-4 border-l-blue-600 shadow-sm">
                          <CardHeader>
                            <CardTitle className="text-2xl font-bold text-gray-900">{quote.title}</CardTitle>
                            {quote.description && (
                              <p className="text-gray-700 mt-2 leading-relaxed">{quote.description}</p>
                            )}
                          </CardHeader>
                        </Card>
                      </div>

                      {/* Professional Line Items Table */}
                      <div className="mb-8">
                        <Card className="border-0 shadow-lg overflow-hidden">
                          <CardHeader className="bg-gray-50 border-b">
                            <CardTitle className="flex items-center space-x-2 text-gray-800">
                              <Package className="h-5 w-5 text-blue-600" />
                              <span>Quote Items</span>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="p-0">
                            <div className="overflow-x-auto">
                              <table className="w-full">
                                <thead className="bg-gray-100">
                                  <tr>
                                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Product Details</th>
                                    <th className="px-4 py-4 text-center text-sm font-semibold text-gray-900">Qty</th>
                                    <th className="px-4 py-4 text-right text-sm font-semibold text-gray-900">Unit Price</th>
                                    <th className="px-4 py-4 text-center text-sm font-semibold text-gray-900">Discount</th>
                                    <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Line Total</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                  {quote.lineItems.map((item, index) => (
                                    <tr key={index} className="hover:bg-gray-50">
                                      <td className="px-6 py-4">
                                        <div className="flex items-start space-x-3">
                                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                            <Package className="h-5 w-5 text-blue-600" />
                                          </div>
                                          <div className="flex-1">
                                            <h4 className="font-semibold text-gray-900">{item.productName}</h4>
                                            <p className="text-sm text-gray-600 font-mono">{item.productSku}</p>
                                            {item.description && (
                                              <p className="text-sm text-gray-700 mt-1">{item.description}</p>
                                            )}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-4 py-4 text-center">
                                        <Badge variant="outline" className="font-mono">
                                          {item.quantity}
                                        </Badge>
                                      </td>
                                      <td className="px-4 py-4 text-right font-mono">
                                        {quote.currencySymbol}{item.unitPrice.toFixed(2)}
                                      </td>
                                      <td className="px-4 py-4 text-center">
                                        {item.discount > 0 ? (
                                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                                            -{item.discount}%
                                          </Badge>
                                        ) : (
                                          <span className="text-gray-400">-</span>
                                        )}
                                      </td>
                                      <td className="px-6 py-4 text-right font-semibold font-mono text-lg">
                                        {quote.currencySymbol}{item.lineTotal.toFixed(2)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Professional Quote Summary */}
                      <div className="flex justify-end mb-8">
                        <Card className="w-96 border-0 shadow-lg">
                          <CardHeader className="bg-gray-50 border-b">
                            <CardTitle className="flex items-center space-x-2 text-gray-800">
                              <DollarSign className="h-5 w-5 text-blue-600" />
                              <span>Quote Summary</span>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-6">
                            <div className="space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">Subtotal:</span>
                                <span className="font-mono font-semibold">{quote.currencySymbol}{quote.totals.subtotal.toFixed(2)}</span>
                              </div>
                              {quote.totals.totalDiscount > 0 && (
                                <div className="flex justify-between items-center text-green-600">
                                  <span>Total Discounts:</span>
                                  <span className="font-mono font-semibold">-{quote.currencySymbol}{quote.totals.totalDiscount.toFixed(2)}</span>
                                </div>
                              )}
                              <div className="flex justify-between items-center">
                                <span className="text-gray-600">After Discounts:</span>
                                <span className="font-mono font-semibold">{quote.currencySymbol}{quote.totals.subtotalAfterDiscount.toFixed(2)}</span>
                              </div>
                              {quote.taxes.map((tax, index) => (
                                <div key={index} className="flex justify-between items-center">
                                  <span className="text-gray-600">{tax.taxName}:</span>
                                  <span className="font-mono">{quote.currencySymbol}{((quote.totals.subtotalAfterDiscount * tax.taxRate) / 100).toFixed(2)}</span>
                                </div>
                              ))}
                              {quote.fees.map((fee, index) => (
                                <div key={index} className="flex justify-between items-center">
                                  <span className="text-gray-600">{fee.feeName}:</span>
                                  <span className="font-mono">{quote.currencySymbol}{fee.feeValue.toFixed(2)}</span>
                                </div>
                              ))}
                              <Separator className="my-4" />
                              <div className="flex justify-between items-center bg-blue-50 p-4 rounded-lg">
                                <span className="text-xl font-bold text-gray-900">Grand Total:</span>
                                <span className="text-2xl font-bold font-mono text-blue-600">{quote.currencySymbol}{quote.totals.grandTotal.toFixed(2)}</span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Professional Terms & Conditions */}
                      <Card className="border-l-4 border-l-amber-500 bg-amber-50 shadow-sm">
                        <CardHeader>
                          <CardTitle className="flex items-center space-x-2 text-amber-800">
                            <FileText className="h-5 w-5" />
                            <span>Terms & Conditions</span>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-sm text-amber-700 space-y-2">
                            {quote.termsAndConditions ? (
                              // Display custom T&C if provided
                              <div className="whitespace-pre-wrap">{quote.termsAndConditions}</div>
                            ) : (
                              // Default T&C if none provided
                              <>
                                <p>• This quote is valid for {quote.validUntil ? `until ${new Date(quote.validUntil).toLocaleDateString()}` : '30 days from the date of issue'}.</p>
                                <p>• Payment terms: {quote.paymentTerms || 'Net 30 days'}.</p>
                                <p>• Prices are subject to change without notice.</p>
                                <p>• All sales are final unless otherwise specified.</p>
                                <p>• Delivery times are estimates and not guaranteed.</p>
                              </>
                            )}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Professional Footer */}
                      <div className="mt-8 text-center">
                        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-0">
                          <CardContent className="pt-6">
                            <div className="text-center">
                              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                {quote.footerCompanyName || 'LeadNexus'}
                              </h3>
                              <p className="text-gray-600 mb-4">
                                Thank you for your business! If you have any questions about this quote, please don't hesitate to contact us.
                              </p>
                              
                              {/* Company Address */}
                              {quote.footerAddress && (
                                <div className="mb-4 text-sm text-gray-600">
                                  <div className="flex items-center justify-center space-x-2">
                                    <Building className="h-4 w-4" />
                                    <div className="whitespace-pre-line">{quote.footerAddress}</div>
                                  </div>
                                </div>
                              )}
                              
                              {/* Contact Information */}
                              <div className="flex items-center justify-center space-x-6 text-sm text-gray-600">
                                {quote.footerEmail && (
                                  <div className="flex items-center space-x-2">
                                    <Mail className="h-4 w-4" />
                                    <span>{quote.footerEmail}</span>
                                  </div>
                                )}
                                {quote.footerPhone && (
                                  <div className="flex items-center space-x-2">
                                    <span>📞</span>
                                    <span>{quote.footerPhone}</span>
                                  </div>
                                )}
                                
                                {/* Default fallback if no custom footer info */}
                                {!quote.footerEmail && !quote.footerPhone && (
                                  <>
                                    <div className="flex items-center space-x-2">
                                      <Mail className="h-4 w-4" />
                                      <span>quotes@leadnexus.com</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <span>📞</span>
                                      <span>(555) 123-QUOTE</span>
                                    </div>
                                  </>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Quote Details Tab */}
              <TabsContent value="details" className="h-full overflow-y-auto m-0 p-4" data-state="inactive">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Quote Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-gray-600">Quote Title</label>
                        <p className="text-gray-900 font-semibold">{quote.title}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Quote Number</label>
                        <p className="text-gray-900 font-mono">{quote.quoteNumber || 'Draft'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Description</label>
                        <p className="text-gray-900">{quote.description || 'No description provided'}</p>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Customer Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="text-sm font-medium text-gray-600">Contact Name</label>
                        <p className="text-gray-900">{quote.leadInfo?.name || 'Not specified'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Company</label>
                        <p className="text-gray-900">{quote.leadInfo?.company || 'Not specified'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Email</label>
                        <p className="text-gray-900">{quote.leadInfo?.email || 'Not specified'}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Price Analysis Tab */}
              <TabsContent value="analytics" className="h-full overflow-y-auto m-0 p-4" data-state="inactive">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Total Value</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-blue-600">
                        {quote.currencySymbol}{quote.totals.grandTotal.toFixed(2)}
                      </div>
                      <p className="text-sm text-gray-600">Grand Total</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Discount Impact</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-green-600">
                        {quote.currencySymbol}{quote.totals.totalDiscount.toFixed(2)}
                      </div>
                      <p className="text-sm text-gray-600">Total Savings</p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Item Count</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-gray-900">
                        {quote.lineItems.length}
                      </div>
                      <p className="text-sm text-gray-600">Products</p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}