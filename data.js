// Data module for Blogs and System Design Configurations

export const blogs = [
  {
    id: "scaling-10m-users",
    title: "SCALING TO 10M USERS: A SYSTEM DESIGN BLUEPRINT",
    date: "1997-10-15",
    author: "SYSTEM_ARCHITECT_95",
    category: "SCALING",
    summary: "A practical guide to scaling your web servers from a single workstation to ten million concurrent visitors.",
    content: `Scaling a system is not about buying a larger mainframe. It's about designing a topology that distributes load horizontally, eliminating single points of failure.

Let's review the step-by-step blueprint to scale from 1 user to 10,000,000 users.

### Step 1: The Monolithic Workstation (1 - 100 Users)
At this stage, your web server, application code, and database run on the same physical machine. The database is likely a simple flat file or a local relational instance.
*   **Bottleneck**: CPU, RAM, and disk I/O are shared. A single crash brings the entire system down.

### Step 2: Decoupling the Database (100 - 10,000 Users)
Move the database to a separate, dedicated server. Your web server now communicates with the database server over a high-speed local network (LAN).
*   **Why?**: Database queries require different resources (high RAM and disk speed) compared to serving HTML pages (high CPU and network bandwidth). Separating them allows you to optimize each machine independently.

### Step 3: Horizontal Expansion with a Load Balancer (10,000 - 100,000 Users)
When a single web server can no longer handle incoming requests, you must deploy multiple web servers. We place a Load Balancer (e.g., hardware appliances or software proxies) in front of the servers.
*   **Routing Algorithms**: Round Robin, Least Connections, or IP Hash.
*   **State Management**: Web servers must become stateless. Session details must be stored in a shared session store (like Redis) rather than local RAM.

### Step 4: Caching Layer and CDN (100,000 - 1,000,000 Users)
Database read queries are slow. We insert a Cache layer (Read-Through cache) in front of the database. Static assets (images, stylesheets, files) are offloaded to a Content Delivery Network (CDN) distributed globally.
*   **Cache Hits**: Queries are returned in milliseconds directly from memory, reducing database CPU utilization from 90% down to 10%.

### Step 5: Database Replication and Sharding (1,000,000 - 10,000,000 Users)
The database becomes the ultimate bottleneck.
1.  **Read/Write Split**: Implement primary-replica replication. Writes go to the primary database, reads are distributed across multiple read replicas.
2.  **Database Sharding**: Partition your tables horizontally across multiple databases based on a shard key (e.g., \`user_id % 4\`). Each database holds only 25% of the total dataset.

By utilizing these horizontal boundaries, your system can survive the internet traffic of tomorrow!`
  },
  {
    id: "monoliths-in-1997",
    title: "THE LOST ART OF SIMPLICITY: IN PRAISE OF MONOLITHS",
    date: "1997-11-02",
    author: "CODE_PURIST_98",
    category: "ARCHITECTURE",
    summary: "Why you should hesitate before breaking your codebase into microservices. A manifesto for developer velocity.",
    content: `In the pursuit of modern architecture, developers often rush to break their applications into microservices. However, this introduces substantial operational complexity, network latency, and data consistency issues.

Let us explore why the monolith remains the gold standard for most software projects.

### The True Cost of Microservices
When you divide your application into microservices, you trade code complexity for **operational complexity**.
*   **Distributed Transactions**: In a monolith, writing to multiple tables is wrapped in a simple, atomic SQL transaction. In microservices, you must implement complex patterns like Sagas or Two-Phase Commit (2PC) to ensure data consistency across services.
*   **Network Overhead**: Local memory calls (which take nanoseconds) are replaced by REST, gRPC, or queue-based network calls (which take milliseconds and can fail due to network partitions).
*   **Debugging Nightmare**: Tracing a bug across 10 different codebases, log files, and network hops requires specialized distributed tracing tools.

### When is a Monolith the Correct Choice?
1.  **Early Stage Projects**: When your product-market fit is still evolving, code boundaries shift rapidly. Refactoring code within a monolith is simple; refactoring boundaries across multiple microservices requires rewriting APIs and coordinate deployments.
2.  **Small Teams**: If your engineering team is under 20 people, the overhead of managing Docker configurations, Kubernetes clusters, and API gateways will consume more time than building actual business value.
3.  **High Internal Cohesion**: If your domains are tightly coupled, keeping them in the same codebase makes development and deployment frictionless.

### Modern Monolith Best Practices
Before moving to microservices, ensure your monolith is structured as a **Modular Monolith**:
*   Define strict directory structures representing different subdomains.
*   Prevent cross-domain queries by enforcing that subdomains only interact through well-defined public interfaces.
*   Keep database tables separated logically; avoid cross-module SQL joins where possible.

Remember: Build a monolith until it hurts, and only then split it into microservices when team scaling or specific scaling requirements demand it.`
  },
  {
    id: "rate-limiting-algorithms",
    title: "DEMYSTIFYING RATE LIMITERS: TOKEN BUCKET ALGORITHM",
    date: "1997-12-20",
    author: "SECURITY_GURU",
    category: "ALGORITHMS",
    summary: "How to protect your servers from Denial of Service (DoS) attacks using the mathematical beauty of Token Buckets.",
    content: `A rate limiter controls the rate of traffic sent by a client or user. If a client exceeds the limit, the API blocks further requests and returns HTTP status code 429 (Too Many Requests).

In this article, we break down the **Token Bucket** algorithm, which is the industry standard for API rate limiting.

### How the Token Bucket Works
Imagine a physical bucket that holds a maximum capacity of $D$ tokens.
1.  The bucket is filled with tokens at a constant rate of $R$ tokens per second.
2.  Once the bucket is full, new tokens overflow and are discarded.
3.  When a request arrives, the rate limiter checks if there is at least 1 token in the bucket.
    *   If a token exists, we remove 1 token and allow the request to proceed.
    *   If no tokens exist, the request is rejected immediately.

### Mathematical Formulation
To implement this efficiently in a database or Redis, we don't actually run a background thread that adds tokens every second. That would consume too much CPU.

Instead, we compute the number of tokens **on-the-fly** whenever a request arrives:
\`\`\`
current_time = now()
elapsed_time = current_time - last_request_time
new_tokens = elapsed_time * fill_rate
tokens = min(capacity, current_tokens + new_tokens)
\`\`\`

### Comparison of Rate Limiting Algorithms
*   **Token Bucket**: Allows bursts of traffic (up to the capacity of the bucket). Very memory efficient.
*   **Leaky Bucket**: Processes requests at a constant, smooth rate. Good for systems requiring stable processing speed, but delays request execution (uses a queue).
*   **Fixed Window Counter**: Divides time into fixed windows (e.g., 1 minute). Simple, but traffic spikes at the edge of windows can double the limit.
*   **Sliding Window Log**: Tracks timestamp logs of every request. Extremely accurate, but consumes excessive memory as it stores all request timestamps.

Implementing a Token Bucket in Redis using Lua scripting ensures the token calculation and update happen atomically, avoiding race conditions in highly distributed systems.`
  }
];

export const systemDesigns = [
  {
    id: "distributed-cache",
    title: "Distributed Cache (Read-Through Pattern)",
    description: "In a read-through cache architecture, the application queries the cache first. If a cache miss occurs, the cache itself queries the database, updates its value, and returns it to the client. This reduces read latency and protects the primary SQL database from overload.",
    nodes: [
      {
        id: "client",
        label: "Client Browser",
        type: "client",
        x: 10,
        y: 35,
        details: "The client makes an HTTP GET request to fetch data (e.g., an article or product page). In 1997, this is likely Netscape Navigator or Internet Explorer 4."
      },
      {
        id: "lb",
        label: "Load Balancer",
        type: "network",
        x: 30,
        y: 35,
        details: "Distributes incoming traffic across multiple web servers. It performs health checks and ensures no single web server is overloaded with requests."
      },
      {
        id: "app",
        label: "Web Server (App)",
        type: "server",
        x: 50,
        y: 35,
        details: "Executes the business logic. It checks the Cache cluster for data. If missing, it initiates the database query and populates the cache."
      },
      {
        id: "cache",
        label: "Redis Cache Cluster",
        type: "cache",
        x: 75,
        y: 15,
        details: "An in-memory, key-value store. It stores query results in RAM. Access time is sub-millisecond, compared to database disk queries."
      },
      {
        id: "db",
        label: "Main SQL Database",
        type: "database",
        x: 75,
        y: 55,
        details: "The persistent system of record (e.g., PostgreSQL or Oracle). Written to disk. It handles complex relational queries but is slower than memory cache."
      }
    ],
    connections: [
      { from: "client", to: "lb", label: "HTTP GET" },
      { from: "lb", to: "app", label: "Route" },
      { from: "app", to: "cache", label: "1. Read" },
      { from: "app", to: "db", label: "2. SQL (Miss)" },
      { from: "db", to: "cache", label: "3. Write" }
    ]
  },
  {
    id: "rate-limiter",
    title: "API Rate Limiting with Redis Token Bucket",
    description: "This design illustrates an API Gateway utilizing a distributed Redis instance to perform token-bucket rate limiting. If a user tries to spam the API, they will receive an HTTP 429 error, saving compute resources on backend application servers.",
    nodes: [
      {
        id: "client",
        label: "API Clients",
        type: "client",
        x: 10,
        y: 35,
        details: "Clients or third-party integrations sending requests to the API. Could be a legitimate user or a malicious crawler."
      },
      {
        id: "gateway",
        label: "API Gateway",
        type: "network",
        x: 40,
        y: 35,
        details: "The single entry point for all API requests. It performs authentication, logging, and intercepts calls to verify rate limits before routing."
      },
      {
        id: "redis",
        label: "Redis Token Store",
        type: "cache",
        x: 40,
        y: 70,
        details: "Stores rate-limiting metadata (e.g., 'user_123:tokens = 4' and 'user_123:last_update'). API Gateway runs an atomic Lua script to check/update tokens."
      },
      {
        id: "backend",
        label: "Backend Microservices",
        type: "server",
        x: 75,
        y: 35,
        details: "The internal business logic servers. They only receive requests that have successfully passed the rate limiter, protecting them from spikes."
      }
    ],
    connections: [
      { from: "client", to: "gateway", label: "API Call" },
      { from: "gateway", to: "redis", label: "1. Check Tokens" },
      { from: "redis", to: "gateway", label: "2. Return Status" },
      { from: "gateway", to: "backend", label: "3. Forward" }
    ]
  },
  {
    id: "pub-sub",
    title: "Event-Driven Pub/Sub Architecture",
    description: "An event-driven architecture decouples services using an asynchronous message broker. The publisher publishes events (e.g., 'Order Created') to a topic, and multiple consumer services process that message independently in the background, promoting high reliability.",
    nodes: [
      {
        id: "publisher",
        label: "Order Service (Pub)",
        type: "server",
        x: 10,
        y: 35,
        details: "Processes order checkout requests. Instead of synchronously calling inventory or billing APIs, it publishes an 'OrderCreated' event to the Message Broker."
      },
      {
        id: "broker",
        label: "Message Broker (Topic)",
        type: "network",
        x: 45,
        y: 35,
        details: "Receives events and routes them to queues. In 1997, this could be early enterprise service buses (ESB), or Kafka/RabbitMQ in modern systems."
      },
      {
        id: "cons1",
        label: "Inventory Service",
        type: "server",
        x: 80,
        y: 15,
        details: "Subscribed to 'OrderCreated'. It consumes messages to reserve stock items in the database. Processes events asynchronously."
      },
      {
        id: "cons2",
        label: "Notification Service",
        type: "server",
        x: 80,
        y: 35,
        details: "Subscribed to 'OrderCreated'. It sends email or SMS receipt confirmations to customers. A failure here does not block stock reservation."
      },
      {
        id: "cons3",
        label: "Analytics Service",
        type: "server",
        x: 80,
        y: 55,
        details: "Subscribed to 'OrderCreated'. It tracks user buying behavior. Runs on its own schedule without impacting core transaction flows."
      }
    ],
    connections: [
      { from: "publisher", to: "broker", label: "Publish Event" },
      { from: "broker", to: "cons1", label: "Deliver" },
      { from: "broker", to: "cons2", label: "Deliver" },
      { from: "broker", to: "cons3", label: "Deliver" }
    ]
  }
];

export const initialHitCount = 12984; // Start counter at classic retro value
export const bioInfo = {
  name: "SYS_ARCHITECT_95",
  tagline: "Building scalable distributed networks since Dial-Up was cool.",
  bio: `Welcome to my homepage! I am a distributed systems engineer, frontend hacker, and retro enthusiast. I build high-availability software architectures and write clean code.

This site is built with pure, unadulterated HTML, CSS, and JS. No massive JS bundles, no complex compilers, just plain web standards running at 800x600 resolution (best viewed in Netscape Navigator 4.0 or above).`,
  skills: [
    "Distributed Systems Architecture",
    "Load Balancing Topologies",
    "Caching Strategies (Redis/Memcached)",
    "HTML 4.0 / CSS Beveling",
    "MS-DOS terminal automation",
    "Dial-up sound reproduction"
  ],
  links: [
    { label: "My Netscape guestbook (under construction)", url: "#" },
    { label: "Check my system configuration (MS-DOS)", url: "#dos-prompt" },
    { label: "Web Ring member (Retro Web)", url: "#" }
  ]
};
