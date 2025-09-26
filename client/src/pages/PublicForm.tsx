import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle } from "lucide-react";

interface FormField {
  id: string;
  type: 'text' | 'email' | 'phone' | 'textarea' | 'select' | 'checkbox' | 'date';
  label: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
}

interface FormStyle {
  backgroundColor: string;
  textColor: string;
  primaryColor: string;
  borderRadius: string;
  fontFamily: string;
  maxWidth: string;
}

interface LeadForm {
  id: number;
  name: string;
  description: string;
  fields: FormField[];
  style: FormStyle;
  isActive: boolean;
}

export default function PublicForm() {
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<LeadForm | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchForm = async () => {
      try {
        const response = await fetch(`/api/forms/${id}`);
        if (!response.ok) {
          throw new Error('Form not found');
        }
        const formData = await response.json();
        
        if (!formData.isActive) {
          throw new Error('This form is no longer active');
        }
        
        setForm(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load form');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchForm();
    }
  }, [id]);

  const handleInputChange = (fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    // Validate required fields
    const missingFields = form.fields.filter(field => 
      field.required && (!formData[field.id] || formData[field.id].toString().trim() === '')
    );

    if (missingFields.length > 0) {
      toast({
        title: "Missing required fields",
        description: `Please fill in: ${missingFields.map(f => f.label).join(', ')}`,
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/forms/${id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to submit form');
      }

      setIsSubmitted(true);
      toast({
        title: "Form submitted successfully!",
        description: "Thank you for your submission. We'll be in touch soon.",
      });
    } catch (err) {
      toast({
        title: "Submission failed",
        description: "Please try again or contact support",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderField = (field: FormField) => {
    const value = formData[field.id] || '';
    
    switch (field.type) {
      case 'text':
        return (
          <Input
            type="text"
            value={value}
            onChange={(e) => handleInputChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            style={{
              borderRadius: form?.style.borderRadius,
              borderColor: form?.style.primaryColor + '40',
            }}
          />
        );
        
      case 'email':
        return (
          <Input
            type="email"
            value={value}
            onChange={(e) => handleInputChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            style={{
              borderRadius: form?.style.borderRadius,
              borderColor: form?.style.primaryColor + '40',
            }}
          />
        );
        
      case 'phone':
        return (
          <Input
            type="tel"
            value={value}
            onChange={(e) => handleInputChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            style={{
              borderRadius: form?.style.borderRadius,
              borderColor: form?.style.primaryColor + '40',
            }}
          />
        );
        
      case 'textarea':
        return (
          <Textarea
            value={value}
            onChange={(e) => handleInputChange(field.id, e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
            rows={4}
            style={{
              borderRadius: form?.style.borderRadius,
              borderColor: form?.style.primaryColor + '40',
            }}
          />
        );
        
      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleInputChange(field.id, e.target.value)}
            required={field.required}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2"
            style={{
              borderRadius: form?.style.borderRadius,
              borderColor: form?.style.primaryColor + '40',
            }}
          >
            <option value="">Select an option</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>
                {option}
              </option>
            ))}
          </select>
        );
        
      case 'checkbox':
        return (
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={!!value}
              onChange={(e) => handleInputChange(field.id, e.target.checked)}
              required={field.required}
              style={{ accentColor: form?.style.primaryColor }}
            />
            <span>{field.placeholder || field.label}</span>
          </div>
        );
        
      case 'date':
        return (
          <Input
            type="date"
            value={value}
            onChange={(e) => handleInputChange(field.id, e.target.value)}
            required={field.required}
            style={{
              borderRadius: form?.style.borderRadius,
              borderColor: form?.style.primaryColor + '40',
            }}
          />
        );
        
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-lg">Loading form...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="text-red-500 text-lg font-semibold mb-2">Error</div>
            <div className="text-gray-600">{error}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="text-gray-600">Form not found</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{
          backgroundColor: form.style.backgroundColor,
          fontFamily: form.style.fontFamily,
        }}
      >
        <Card className="w-full" style={{ maxWidth: form.style.maxWidth, margin: '0 auto' }}>
          <CardContent className="p-8 text-center">
            <div className="mb-4">
              <CheckCircle 
                className="mx-auto h-16 w-16" 
                style={{ color: form.style.primaryColor }}
              />
            </div>
            <h2 className="text-2xl font-bold mb-2" style={{ color: form.style.textColor }}>
              Thank You!
            </h2>
            <p className="text-gray-600">
              Your form has been submitted successfully. We'll be in touch with you soon.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen py-8 px-4"
      style={{
        backgroundColor: form.style.backgroundColor,
        fontFamily: form.style.fontFamily,
      }}
    >
      <div className="container mx-auto" style={{ maxWidth: form.style.maxWidth }}>
        <Card>
          <CardHeader>
            <CardTitle 
              className="text-2xl font-bold"
              style={{ color: form.style.textColor }}
            >
              {form.name}
            </CardTitle>
            {form.description && (
              <p className="text-gray-600">{form.description}</p>
            )}
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {form.fields.map((field) => (
                <div key={field.id}>
                  <Label className="block text-sm font-medium mb-2">
                    {field.label}
                    {field.required && (
                      <span className="text-red-500 ml-1">*</span>
                    )}
                  </Label>
                  {renderField(field)}
                </div>
              ))}
              
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 text-white font-medium transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: form.style.primaryColor,
                  borderRadius: form.style.borderRadius,
                }}
              >
                {isSubmitting ? 'Submitting...' : 'Submit'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}