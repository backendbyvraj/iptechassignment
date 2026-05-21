import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLogin } from "../hooks/useAuthMutations";
import Input from "../components/Input";
import Button from "../components/Button";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormInputs = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const { login: authLogin } = useAuth();
  const { mutate: loginUser, isPending } = useLogin();

  const { register, handleSubmit, formState: { errors } } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (data: LoginFormInputs) => {
    loginUser(data, {
      onSuccess: (res) => {
        authLogin(res);
      },
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-950 via-slate-900 to-black py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Dynamic Background Glows */}
      <div className="absolute top-1/4 -left-10 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
      <div className="absolute bottom-1/4 -right-10 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>

      <div className="max-w-md w-full space-y-8 p-10 bg-slate-900/60 border border-slate-800/80 backdrop-blur-2xl rounded-3xl shadow-2xl shadow-black/50 relative z-10">
        <div>
          <div className="flex justify-center mb-2">
            <span className="text-4xl">🚀</span>
          </div>
          <h2 className="mt-4 text-center text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-indigo-400 to-purple-400">
            Welcome Back
          </h2>
          <p className="mt-2 text-center text-sm text-slate-400">
            Don't have an account?
            <Link to="/register" className="font-semibold text-indigo-400 hover:text-indigo-300 ml-1 transition-colors">
              Create an account
            </Link>
          </p>
        </div>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <Input
            label="Email address"
            id="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            {...register("email")}
            error={errors.email?.message}
          />
          <Input
            label="Password"
            id="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            {...register("password")}
            error={errors.password?.message}
          />

          <div className="pt-2">
            <Button 
              type="submit" 
              className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold shadow-lg shadow-indigo-500/25 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0" 
              isLoading={isPending}
            >
              Sign in to Workspace
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
