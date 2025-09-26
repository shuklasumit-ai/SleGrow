import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { UseFormReturn } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import type { InsertAccount } from "@shared/schema";

interface AccountFormFieldsProps {
  form: UseFormReturn<InsertAccount>;
  users?: Array<{ id: number; firstName?: string; lastName?: string; username?: string }>;
}

export function AccountFormFields({ form, users = [] }: AccountFormFieldsProps) {
  // Fetch master data for dropdowns
  const { data: accountTypes = [], isLoading: accountTypesLoading } = useQuery({
    queryKey: ["/api/account-types"],
  });

  const { data: accountStages = [], isLoading: accountStagesLoading } = useQuery({
    queryKey: ["/api/account-stages"],
  });

  const { data: industries = [], isLoading: industriesLoading } = useQuery({
    queryKey: ["/api/industries"],
  });

  const { data: currencies = [], isLoading: currenciesLoading } = useQuery({
    queryKey: ["/api/currencies"],
  });

  // Get selected currency for dynamic labeling
  const selectedCurrencyId = form.watch("currencyId");
  const selectedCurrency = currencies.find(c => c.id === selectedCurrencyId);
  const currencyCode = selectedCurrency?.code || "USD";
  const currencySymbol = selectedCurrency?.symbol || "$";


  return (
    <div className="space-y-6">
      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Basic Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="accountName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Company Name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="accountType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Type *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select account type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {accountTypesLoading ? (
                      <SelectItem value="loading" disabled>Loading Master Data...</SelectItem>
                    ) : accountTypes.length === 0 ? (
                      <SelectItem value="empty" disabled>No Account Types Found</SelectItem>
                    ) : (
                      accountTypes.filter(type => type.isActive).map(type => (
                        <SelectItem key={type.id} value={type.code.toLowerCase()}>
                          {type.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="industry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Industry</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {industriesLoading ? (
                      <SelectItem value="loading" disabled>Loading Master Data...</SelectItem>
                    ) : industries.length === 0 ? (
                      <SelectItem value="empty" disabled>No Industries Found</SelectItem>
                    ) : (
                      industries.filter(industry => industry.isActive).map(industry => (
                        <SelectItem key={industry.id} value={industry.code.toLowerCase()}>
                          {industry.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="currencyId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Currency *</FormLabel>
                <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString()}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {currenciesLoading ? (
                      <SelectItem value="loading" disabled>Loading Currencies...</SelectItem>
                    ) : currencies.length === 0 ? (
                      <SelectItem value="empty" disabled>No Currencies Found</SelectItem>
                    ) : (
                      currencies.filter(currency => currency.isActive).map(currency => (
                        <SelectItem key={currency.id} value={currency.id.toString()}>
                          {currency.name} ({currency.symbol})
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="companySize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company Size</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select company size" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="1-10">1-10 employees</SelectItem>
                    <SelectItem value="11-50">11-50 employees</SelectItem>
                    <SelectItem value="51-200">51-200 employees</SelectItem>
                    <SelectItem value="201-500">201-500 employees</SelectItem>
                    <SelectItem value="501-1000">501-1000 employees</SelectItem>
                    <SelectItem value="1000+">1000+ employees</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="annualRevenue"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Annual Revenue ({currencyCode})</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    placeholder={`1000000 ${currencySymbol}`} 
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Website</FormLabel>
                <FormControl>
                  <Input placeholder="https://example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Contact Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Contact Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="headOfficePhone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Head Office Phone</FormLabel>
                <FormControl>
                  <Input placeholder="+1 (555) 123-4567" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="corporateEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Corporate Email</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="contact@company.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Address Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Address Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <FormControl>
                  <Input placeholder="New York" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="region"
            render={({ field }) => (
              <FormItem>
                <FormLabel>State/Region</FormLabel>
                <FormControl>
                  <Input placeholder="NY" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Country</FormLabel>
                <FormControl>
                  <Input placeholder="United States" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="zipCode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Zip/Postal Code</FormLabel>
                <FormControl>
                  <Input placeholder="10001" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Account Segmentation */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Account Segmentation</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="accountTier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Tier</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select tier" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="A">Tier A</SelectItem>
                    <SelectItem value="B">Tier B</SelectItem>
                    <SelectItem value="C">Tier C</SelectItem>
                    <SelectItem value="Enterprise">Enterprise</SelectItem>
                    <SelectItem value="Mid">Mid-Market</SelectItem>
                    <SelectItem value="SMB">Small Business</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="customerSegment"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Customer Segment</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Enterprise SaaS" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="territory"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Territory</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., North America" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="salesRegion"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Sales Region</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., East Coast" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {users.length > 0 && (
            <FormField
              control={form.control}
              name="assignedAccountManager"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Account Manager</FormLabel>
                  <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value?.toString() || ""}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select account manager" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id.toString()}>
                          {user.firstName && user.lastName 
                            ? `${user.firstName} ${user.lastName}`
                            : user.username || `User ${user.id}`
                          }
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>
      </div>

      {/* Account Stage */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Account Status</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="accountStage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Account Stage</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || ""}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {accountStagesLoading ? (
                      <SelectItem value="loading" disabled>Loading Master Data...</SelectItem>
                    ) : accountStages.length === 0 ? (
                      <SelectItem value="empty" disabled>No Account Stages Found</SelectItem>
                    ) : (
                      accountStages
                        .filter(stage => stage.isActive)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map(stage => (
                          <SelectItem key={stage.id} value={stage.code.toLowerCase()}>
                            {stage.name}
                          </SelectItem>
                        ))
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="engagementScore"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Engagement Score (0-100)</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    min="0" 
                    max="100" 
                    placeholder="50" 
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">Additional Information</h3>
        <FormField
          control={form.control}
          name="accountNotes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Account Notes</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Add any additional notes about this account..."
                  className="min-h-[100px]"
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}