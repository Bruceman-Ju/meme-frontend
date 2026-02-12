// src/App.jsx
import {useEffect, useState} from 'react';
import {ethers} from 'ethers';

// 合约地址（替换为你在 Sepolia 部署的地址）
// 0x71f2c22e8896c201593c78EAc2C5972E1f03D0C6
// 0x9c2edb4b6a7D2CC6960423ce9c61de4d109532f1
const MEME_TOKEN_ADDRESS = "0x71f2c22e8896c201593c78EAc2C5972E1f03D0C6";
const UNISWAP_ROUTER_ADDRESS = "0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008"; // Sepolia V2 Router
const UNISWAP_V2_PAIR_ADDRESS = "0xb845F5c60358736391419a92AFfaE3A05D9d3D3A";
const WETH_ADDRESS = "0x7b79995e5f793A07Bc00c21412e50Ecae098E7f9"; // Sepolia WETH

const MEME_ABI = [
    "function balanceOf(address) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function decimals() view returns (uint8)"
];

const WETH_ABI = [
    "function balanceOf(address) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function decimals() view returns (uint8)"
];

const ROUTER_ABI = [
    "function swapExactETHForTokens(uint256 amountOutMin, address[] calldata path, address to, uint256 deadline) payable returns (uint256[] memory amounts)",
    "function swapExactTokensForETH(uint256 amountIn, uint256 amountOutMin, address[] calldata path, address to, uint256 deadline) returns (uint256[] memory amounts)",
    "function getAmountsOut(uint amountIn, address[] memory path) public view returns (uint[] memory amounts)",
    "function swapExactTokensForETHSupportingFeeOnTransferTokens(uint amountIn,uint amountOutMin,address[] calldata path,address to,uint deadline) external"
];

const UNISWAP_V2_PAIR_ABI = [
    'function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
    'function token0() external view returns (address)'
];

export default function App() {
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [account, setAccount] = useState("");
    const [memeBalance, setMemeBalance] = useState("0");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [memePriceOnWeth, setMemePriceOnWeth] = useState("0");
    const [wethBalance, setWethBalance] = useState("0");
    const [amountWETH, setAmountWETH] = useState("0.01");
    const [amountMEME, setAmountMEME] = useState("100");


    // 效果：当 account 或 provider 变化时，自动查询余额

    useEffect(() => {
        if (account && provider) {
            fetchBalanceAndPrice(account);
        }
    }, [account, provider]); // 依赖项数组

    // 连接钱包
    const connectWallet = async () => {
        if (window.ethereum) {
            const provider = new ethers.BrowserProvider(window.ethereum);
            await provider.send("eth_requestAccounts", []);
            const signer = await provider.getSigner();
            const addr = await signer.getAddress();

            setProvider(provider);
            setSigner(signer);
            setAccount(addr);
        } else {
            alert("Please install MetaMask!");
        }
    };

    const fetchBalanceAndPrice = async (addr) => {
        const contract = new ethers.Contract(MEME_TOKEN_ADDRESS, MEME_ABI, provider);
        const bal = await contract.balanceOf(addr);
        const decimals = await contract.decimals();
        setMemeBalance(ethers.formatUnits(bal, decimals));

        const pairContract = new ethers.Contract(UNISWAP_V2_PAIR_ADDRESS, UNISWAP_V2_PAIR_ABI, provider);

        // 获取储备量和代币顺序
        const [reserves, token0Address] = await Promise.all([
            pairContract.getReserves(),
            pairContract.token0()
        ]);

        let reserve0 = reserves[0];
        let reserve1 = reserves[1];

        // 确定查询代币相对于基准代币的位置
        const isTokenA0 = (MEME_TOKEN_ADDRESS.toLowerCase() === token0Address.toLowerCase());
        // 如果 tokenA 是 token1，则调换储备量
        if (!isTokenA0) {
            [reserve0, reserve1] = [reserve1, reserve0];
        }

        // 计算价格：价格 = 储备量1 / 储备量0
        // 例如，如果 tokenA 是 USDC，tokenB 是 WETH，则 price 是 1 USDC 值多少 WETH
        // 通常我们计算的是代币相对于主流币（如WETH）的价格，即 1 个代币值多少 WETH
        const price = Number(ethers.formatUnits(reserve1, 18)) / Number(ethers.formatUnits(reserve0, 18));
        setMemePriceOnWeth(price);

        const balanceWei = await provider.getBalance(addr);
        const balanceEth = ethers.formatEther(balanceWei);
        setWethBalance(balanceEth);
    };

    const buyMemeWithWETH = async () => {
        console.log(amountWETH);
        if (!signer) return;
        setLoading(true);
        setMessage("Buying MEME...");

        try {
            const router = new ethers.Contract(UNISWAP_ROUTER_ADDRESS, ROUTER_ABI, signer);
            const path = [WETH_ADDRESS, MEME_TOKEN_ADDRESS];
            const amountOutMin = 0;
            const deadline = Math.floor(Date.now() / 1000) + 600;

            const tx = await router.swapExactETHForTokens(
                amountOutMin,
                path,
                account,
                deadline,
                {value: ethers.parseEther(amountWETH.toString())} // 花 0.01 ETH 买
            );
            await tx.wait();
            setMessage("✅ Buy successful!");
            fetchBalanceAndPrice(account);
        } catch (err) {
            console.error(err);
            setMessage("❌ Transaction failed");
        } finally {
            setLoading(false);
        }
    };

    const sellMEMEForWETH = async () => {
        console.log(amountMEME);
        if (!signer) return;
        setLoading(true);
        setMessage("Selling MEME...");

        try {
            const memeContract = new ethers.Contract(MEME_TOKEN_ADDRESS, MEME_ABI, signer);
            const router = new ethers.Contract(UNISWAP_ROUTER_ADDRESS, ROUTER_ABI, signer);

            // 授权 Router
            const sellAmount = ethers.parseUnits(amountMEME.toString(), 18); // 卖 100 MEME
            const approveTx = await memeContract.approve(UNISWAP_ROUTER_ADDRESS, sellAmount);
            await approveTx.wait();

            const path = [MEME_TOKEN_ADDRESS, WETH_ADDRESS];
            const amountOutMin = 0;
            const deadline = Math.floor(Date.now() / 1000) + 600;

            const tx = await router.swapExactTokensForETHSupportingFeeOnTransferTokens(
                sellAmount,
                amountOutMin,
                path,
                account,
                deadline
            );
            await tx.wait();
            setMessage("✅ Sell successful!");
            fetchBalanceAndPrice(account);
        } catch (err) {
            console.error(err);
            setMessage("❌ Transaction failed");
        } finally {
            setLoading(false);
        }
    }

    const buyMeme = async () => {
        if (!signer) return;
        setLoading(true);
        setMessage("Buying MEME...");

        try {
            const router = new ethers.Contract(UNISWAP_ROUTER_ADDRESS, ROUTER_ABI, signer);
            const path = [WETH_ADDRESS, MEME_TOKEN_ADDRESS];
            const amountOutMin = 0;
            const deadline = Math.floor(Date.now() / 1000) + 600;

            const tx = await router.swapExactETHForTokens(
                amountOutMin,
                path,
                account,
                deadline,
                {value: ethers.parseEther("0.01")} // 花 0.01 ETH 买
            );
            await tx.wait();
            setMessage("✅ Buy successful!");
            fetchBalanceAndPrice(account);
        } catch (err) {
            console.error(err);
            setMessage("❌ Transaction failed");
        } finally {
            setLoading(false);
        }
    };

    const sellMeme = async () => {
        if (!signer) return;
        setLoading(true);
        setMessage("Selling MEME...");

        try {
            const memeContract = new ethers.Contract(MEME_TOKEN_ADDRESS, MEME_ABI, signer);
            const router = new ethers.Contract(UNISWAP_ROUTER_ADDRESS, ROUTER_ABI, signer);

            // 授权 Router
            const sellAmount = ethers.parseUnits("500", 18); // 卖 100 MEME
            const approveTx = await memeContract.approve(UNISWAP_ROUTER_ADDRESS, sellAmount);
            await approveTx.wait();

            const path = [MEME_TOKEN_ADDRESS, WETH_ADDRESS];
            const amountOutMin = 0;
            const deadline = Math.floor(Date.now() / 1000) + 600;

            const tx = await router.swapExactTokensForETHSupportingFeeOnTransferTokens(
                sellAmount,
                amountOutMin,
                path,
                account,
                deadline
            );
            await tx.wait();
            setMessage("✅ Sell successful!");
            fetchBalanceAndPrice(account);
        } catch (err) {
            console.error(err);
            setMessage("❌ Transaction failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{padding: "2rem", fontFamily: "sans-serif"}}>
            <h1>MemeToken DApp</h1>
            {!account ? (
                <button onClick={connectWallet}>Connect Wallet</button>
            ) : (
                <div>
                    <p>Connected: {account.slice(0, 6)}...{account.slice(-4)}</p>
                    <p>MEME Balance: {parseFloat(memeBalance).toFixed(2)}</p>
                    <p>WETH Balance: {parseFloat(wethBalance).toFixed(18)}</p>
                    <p>MEME Current Price(WETH): {parseFloat(memePriceOnWeth).toFixed(18)}</p>
                    <div style={{margin: "10px 0"}}>
                        Swith <input
                        type="text"
                        value={amountWETH}
                        onChange={(e) => setAmountWETH(e.target.value)}
                        placeholder="0.01"
                        style={{margin: "0 10px", padding: "5px"}}/> WETH to MEME
                        <button onClick={buyMemeWithWETH} style={{marginLeft:"10px", padding: "5px 10px"}}>Swap</button>
                    </div>
                    <div style={{margin: "10px 0"}}>
                        Swith <input
                        type="text"
                        value={amountMEME}
                        onChange={(e) => setAmountMEME(e.target.value)}
                        placeholder="0.01"
                        style={{margin: "0 10px", padding: "5px"}}/> MEME to WETH
                        <button onClick={sellMEMEForWETH} style={{marginLeft:"10px", padding: "5px 10px"}}>Swap</button>
                    </div>

                    <button onClick={buyMeme} disabled={loading}>
                        Buy 0.01 ETH worth of MEME
                    </button>

                    <button onClick={sellMeme} disabled={loading} style={{marginLeft: "10px"}}>
                        Sell 500 MEME for ETH
                    </button>
                    {message && <p>{message}</p>}
                </div>
            )}
        </div>
    );
}
