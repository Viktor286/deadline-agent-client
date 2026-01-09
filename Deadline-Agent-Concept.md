# ⊘ Deadline Agent

## Product Concept
+ jira/linear/todo-list
+ thinkbox deadline
+ agent context manager

## Infra engine
- Multiple servers, pools of resources
- Servers are sandboxes:
    - local, network, docker, cloud
    - different CLI apps, environments, auth accounts
    - feature development isolation (force repo/branch copy)
    - in-project task parallelization
    - elevated security

## Mechanics
- Job/task based (sub-task hierarchy)
- Agile wired: planning, specs, progress tracking
  (Common categories: BE/FE/Module/QA/Refactor/Optimization/Bugfix)
- GIT wired: auto branching, auto PRs
- Per task/subtask context/knowledge/roles management (dev, qa, security, product)
  (naturally connects with team of agents)
- Everything is a .md (SGR philosophy compatible but optional)
- TODO list starting simplicity. Async task manager complexity
- Mobile aligned: network infra and todo-list simplicity easily transferable to mobile device UX

## Automation and dataflow
- CLIs automation:
    - bootstrap via templates, AI gen config
    - rebooting/versioning the task and all that jazz
    - prompting automation: templates, agent operator, auto-responders(continue ralph)...
    - outputs re-routes, agent waiting chains
    - human in the loop intervention via UI
    - tasks broadcasting, bidding
    - monitoring, alerting, analytics

## AI
- Advanced agentic capabilities:
    - Project breakdown assistant, including parallelization management and resource usage
      (Smaller, reliable tasks could be easier to parallelize between agents / models)
    - Task execution superviser, reviewer, QA
    - Prompt engineering expert agent

## Notable characteristics 
- cloud/local compatible
- Independent from CLI products (almost)
- Human/AI interchangeable
- Extensible: we operate on bash, so any automation or add-on quickly testable

## Draft notes
Other ideas:
What if we think more git diffs and file system?
Outliner sidebar with prompt-to-commit?

## TODO
- (Task + Subtask + Description context) + CLI agent button to quickly run + Server toggle
- Subtask list CLI indicators instead of copy button
- Close agent button
- Instead of sub-task notes -- branch status in github?

