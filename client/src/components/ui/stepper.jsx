// Title/Description berupa <span> (isi <button> hanya boleh phrasing content).
// Sumber: Origin UI "Stepper" (21st.dev id 769, https://21st.dev/@originui/components/stepper), dikonversi ke JSX + token Catatan Lab.
import * as React from "react"
import { createContext, useContext } from "react"
import { Check, LoaderCircle } from "lucide-react"
import { cn } from "@/lib/utils"

const StepperContext = createContext(undefined)
const StepItemContext = createContext(undefined)

const useStepper = () => {
  const context = useContext(StepperContext)
  if (!context) throw new Error("useStepper must be used within a Stepper")
  return context
}
const useStepItem = () => {
  const context = useContext(StepItemContext)
  if (!context) throw new Error("useStepItem must be used within a StepperItem")
  return context
}

const Stepper = React.forwardRef(({ defaultValue = 0, value, onValueChange, orientation = "horizontal", className, ...props }, ref) => {
  const [activeStep, setInternalStep] = React.useState(defaultValue)
  const setActiveStep = React.useCallback((step) => {
    if (value === undefined) setInternalStep(step)
    onValueChange?.(step)
  }, [value, onValueChange])
  const currentStep = value ?? activeStep
  return (
    <StepperContext.Provider value={{ activeStep: currentStep, setActiveStep, orientation }}>
      <div ref={ref}
        className={cn("group/stepper inline-flex data-[orientation=horizontal]:w-full data-[orientation=horizontal]:flex-row data-[orientation=vertical]:flex-col", className)}
        data-orientation={orientation} {...props} />
    </StepperContext.Provider>
  )
})
Stepper.displayName = "Stepper"

const StepperItem = React.forwardRef(({ step, completed = false, disabled = false, loading = false, className, children, ...props }, ref) => {
  const { activeStep } = useStepper()
  const state = completed || step < activeStep ? "completed" : activeStep === step ? "active" : "inactive"
  const isLoading = loading && step === activeStep
  return (
    <StepItemContext.Provider value={{ step, state, isDisabled: disabled, isLoading }}>
      <div ref={ref}
        className={cn("group/step flex items-center group-data-[orientation=horizontal]/stepper:flex-row group-data-[orientation=vertical]/stepper:flex-col", className)}
        data-state={state} {...(isLoading ? { "data-loading": true } : {})} {...props}>
        {children}
      </div>
    </StepItemContext.Provider>
  )
})
StepperItem.displayName = "StepperItem"

const StepperTrigger = React.forwardRef(({ asChild = false, className, children, ...props }, ref) => {
  const { setActiveStep } = useStepper()
  const { step, state, isDisabled } = useStepItem()
  if (asChild) return <div className={className}>{children}</div>
  return (
    <button ref={ref} type="button"
      className={cn("inline-flex items-center gap-3 rounded-lg pointer-coarse:min-h-11 pointer-coarse:min-w-11 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/80 disabled:pointer-events-none disabled:opacity-50", className)}
      aria-current={state === "active" ? "step" : undefined}
      onClick={() => setActiveStep(step)} disabled={isDisabled} {...props}>
      {children}
    </button>
  )
})
StepperTrigger.displayName = "StepperTrigger"

const StepperIndicator = React.forwardRef(({ asChild = false, className, children, ...props }, ref) => {
  const { state, step, isLoading } = useStepItem()
  return (
    <span ref={ref}
      className={cn("relative flex size-7 shrink-0 items-center justify-center rounded-full border border-input bg-background font-mono text-sm font-medium text-muted-foreground tabular-nums data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=completed]:border-primary data-[state=completed]:bg-primary data-[state=active]:text-primary-foreground data-[state=completed]:text-primary-foreground", className)}
      data-state={state} {...props}>
      {asChild ? children : (
        <>
          <span className="transition-all group-data-[loading=true]/step:scale-0 group-data-[state=completed]/step:scale-0 group-data-[loading=true]/step:opacity-0 group-data-[state=completed]/step:opacity-0 group-data-[loading=true]/step:transition-none">{step}</span>
          <Check className="absolute scale-0 opacity-0 transition-all group-data-[state=completed]/step:scale-100 group-data-[state=completed]/step:opacity-100" size={16} strokeWidth={2.5} aria-hidden="true" />
          {isLoading && (<span className="absolute transition-all"><LoaderCircle className="animate-spin" size={14} strokeWidth={2} aria-hidden="true" /></span>)}
        </>
      )}
    </span>
  )
})
StepperIndicator.displayName = "StepperIndicator"

const StepperTitle = React.forwardRef(({ className, ...props }, ref) => (
  <span ref={ref} className={cn("block text-sm font-semibold", className)} {...props} />
))
StepperTitle.displayName = "StepperTitle"

const StepperDescription = React.forwardRef(({ className, ...props }, ref) => (
  <span ref={ref} className={cn("block text-sm text-muted-foreground", className)} {...props} />
))
StepperDescription.displayName = "StepperDescription"

const StepperSeparator = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref}
    className={cn("m-0.5 bg-border group-data-[orientation=horizontal]/stepper:h-0.5 group-data-[orientation=vertical]/stepper:h-12 group-data-[orientation=horizontal]/stepper:w-full group-data-[orientation=vertical]/stepper:w-0.5 group-data-[orientation=horizontal]/stepper:flex-1 group-data-[state=completed]/step:bg-primary", className)}
    {...props} />
))
StepperSeparator.displayName = "StepperSeparator"

export { Stepper, StepperDescription, StepperIndicator, StepperItem, StepperSeparator, StepperTitle, StepperTrigger }
export default Stepper
