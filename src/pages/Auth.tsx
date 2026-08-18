import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft } from 'lucide-react';
import { Switch } from '@/components/ui/switch';

const Auth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [newCode, setNewCode] = useState<string | null>(null);
  const [isStudent, setIsStudent] = useState(true);
  const [wantsVendor, setWantsVendor] = useState(false);
  const { signIn, signUpCustomer, user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  if (user) return <Navigate to="/" replace />;

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true); setError('');
    const fd = new FormData(e.currentTarget);
    const { error, redirectTo } = await signIn(fd.get('userCode') as string, fd.get('password') as string);
    if (error) setError(error.message);
    else {
      toast({ title: 'Welcome back!' });
      navigate(redirectTo || '/');
    }
    setIsLoading(false);
  };

  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true); setError('');
    const fd = new FormData(e.currentTarget);
    const pw = fd.get('password') as string;
    if (pw !== fd.get('confirmPassword')) { setError('Passwords do not match'); setIsLoading(false); return; }
    const email = (fd.get('email') as string) || '';
    const studentId = (fd.get('studentId') as string) || '';
    if (wantsVendor && (!studentId || !email)) {
      setError('Student vendors must provide a student ID and an email address.');
      setIsLoading(false); return;
    }
    const { error, userCode } = await signUpCustomer({
      fullName: fd.get('fullName') as string,
      phone: fd.get('phone') as string,
      password: pw,
      email,
      isStudent,
      wantsVendor,
      studentId,
    });
    if (error) setError(error.message);
    else if (userCode) {
      setNewCode(userCode);
      toast({ title: 'Account created!', description: `Your user code is ${userCode}. Save it — you'll use it to log in.` });
    }
    setIsLoading(false);
  };


  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <div className="flex-1" />
          </div>
          <CardTitle className="text-2xl font-bold text-primary">Baba Tunde Online Store</CardTitle>
          <CardDescription>For students of the University of Business and Integrated Development</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="userCode">User Code</Label>
                  <Input id="userCode" name="userCode" type="text" placeholder="e.g. ADM001, MNG013, CUS0007" required autoCapitalize="characters" />
                  <p className="text-xs text-muted-foreground">Everyone — customer, manager, admin, driver — signs in with their unique user code.</p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <Input id="signin-password" name="password" type="password" required />
                </div>
                {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
                <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Signing in…' : 'Sign In'}</Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <div className="mb-4 p-3 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">Customer registration only. Staff and store managers are pre-registered by the admin.</p>
              </div>
              {newCode ? (
                <Alert>
                  <AlertDescription>
                    <strong>Account created.</strong> Your user code is <span className="font-mono text-primary">{newCode}</span>.
                    Please save it — you will use it to log in.
                    {wantsVendor && ' Your student vendor request has been sent to the admin for approval.'}
                  </AlertDescription>
                </Alert>
              ) : (
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2"><Label>Full Name</Label><Input name="fullName" required /></div>
                  <div className="space-y-2"><Label>Phone Number</Label><Input name="phone" type="tel" required /></div>
                  <div className="space-y-2">
                    <Label>Email {wantsVendor ? '(required for vendors)' : '(optional)'}</Label>
                    <Input name="email" type="email" required={wantsVendor} />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border p-3">
                    <div>
                      <p className="text-sm font-semibold">UBIDS Student?</p>
                      <p className="text-xs text-muted-foreground">Are you a student of the University of Business and Integrated Development Studies?</p>
                    </div>
                    <Switch checked={isStudent} onCheckedChange={(v) => { setIsStudent(v); if (!v) setWantsVendor(false); }} />
                  </div>

                  {isStudent && (
                    <div className="flex items-center justify-between rounded-xl border p-3">
                      <div>
                        <p className="text-sm font-semibold">Become a Student Vendor?</p>
                        <p className="text-xs text-muted-foreground">Sell items or offer services on the Student Marketplace. Needs admin approval.</p>
                      </div>
                      <Switch checked={wantsVendor} onCheckedChange={setWantsVendor} />
                    </div>
                  )}

                  {isStudent && (
                    <div className="space-y-2">
                      <Label>Student ID {wantsVendor ? '(required)' : '(optional)'}</Label>
                      <Input name="studentId" required={wantsVendor} placeholder="e.g. UBIDS/2024/00123" />
                    </div>
                  )}
                  <div className="space-y-2"><Label>Password</Label><Input name="password" type="password" required minLength={6} /></div>
                  <div className="space-y-2"><Label>Confirm Password</Label><Input name="confirmPassword" type="password" required /></div>
                  {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
                  <Button type="submit" className="w-full" disabled={isLoading}>{isLoading ? 'Creating…' : 'Sign Up'}</Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
